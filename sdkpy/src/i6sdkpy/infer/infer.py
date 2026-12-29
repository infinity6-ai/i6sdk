"""Inference client running local SQLite queries and server-side model evaluation."""

from __future__ import annotations

import datetime
import json
import pathlib
import threading
import time
import uuid
from typing import (
    TYPE_CHECKING,
    Any,
    Callable,
    Dict,
    List,
    Optional,
    Tuple,
    TypedDict,
    Union,
)

if TYPE_CHECKING:
    from ..invoker import ServiceOptions
    from ..services import Sdk

from ..exceptions import I6ApiError, I6ValidationError
from ..internal.downloader import Downloader
from ..internal.eventz import Emitter
from ..internal.fs import Fs
from ..internal.sqlitez import SqliteConn, bootstrap_sqlite, sqlitez

# OPEN_CONN_TTL is how long (seconds) run keeps its connection waiting for select_results before
# a later run closes it (a run whose results never reach select_results).
OPEN_CONN_TTL = 600.0


class InferQueryOptions(TypedDict, total=False):
    """Options for model inference queries."""

    dataset: str
    model_name: str
    partitions: Optional[Dict[str, str]]
    params: Optional[Dict[str, Any]]
    event_table: Optional[str]
    sqlite_url: Optional[str]
    service_options: Optional[Union[ServiceOptions, Dict[str, Any]]]


def partitions_key(partitions: Dict[str, str]) -> str:
    """Builds a deterministic string key from a partitions dictionary."""
    parts = [f"{k}_{partitions[k]}" for k in sorted(partitions.keys())]
    return "-".join(parts) or "default"


def json_copy(data: Any) -> Any:
    """Creates a deep copy of JSON-compatible data matching sdkgo jsonz.Copy."""
    if data is None:
        return None
    return json.loads(json.dumps(data))


def default_select_results(req: Any, results: Any) -> Any:
    """Default recommendation callback executing passthrough JSON copy matching sdkgo DefaultCallback."""
    return json_copy(results)


class Infer:
    """Inference client coordinating local query preparation and remote model prediction."""

    def __init__(
        self,
        services: Sdk,
        fs: Optional[Fs] = None,
        downloader: Optional[Downloader] = None,
        emitter: Optional[Emitter] = None,
    ) -> None:
        self._services = services
        self._fs = fs or Fs()
        self._downloader = downloader or Downloader(self._fs)
        self._emitter = emitter or Emitter(self._services)
        # One connection per inference, from run to select_results, by rec_id: the TEMP tables
        # hydrate makes exist only on the connection that made them, and cache-write reads them.
        self._conns: Dict[str, Tuple[SqliteConn, float]] = {}
        self._conns_lock = threading.Lock()

    def _keep_conn(self, rec_id: str, conn: SqliteConn) -> None:
        """Keeps run's connection for select_results, closing any left longer than OPEN_CONN_TTL."""
        now = time.monotonic()
        with self._conns_lock:
            stale = [k for k, (_, t) in self._conns.items() if now - t > OPEN_CONN_TTL]
            old = [self._conns.pop(k)[0] for k in stale]
            self._conns[rec_id] = (conn, now)
        for c in old:
            c.close()

    def _take_conn(self, rec_id: Any) -> Optional[SqliteConn]:
        """Returns (and forgets) the connection run kept for rec_id, if any."""
        with self._conns_lock:
            kept = self._conns.pop(str(rec_id), None)
        return kept[0] if kept else None

    def _sqlite_url(self, opts: Union[InferQueryOptions, Dict[str, Any]]) -> str:
        """Retrieves the signed download URL for the model SQLite database."""
        if direct_url := opts.get("sqlite_url"):
            return str(direct_url)

        dataset = opts.get("dataset", "")
        model_name = opts.get("model_name", "")
        partitions = opts.get("partitions") or {}
        service_options = opts.get("service_options")

        resp = self._services.apis.dataset.model_get(
            req={
                "params": {
                    "dataset": dataset,
                    "model_name": model_name,
                },
                "payload": {
                    "model_version": partitions.get("version", ""),
                    "model_partitions": partitions,
                },
            },
            opts=service_options,
        )
        if not resp.ok:
            raise I6ApiError(
                message=f"Failed to get model metadata: {resp.text}",
                status=resp.status,
            )
        data = resp.parse() or {}
        urls = data.get("urls") or []
        by_name = {
            f.get("name"): f.get("url")
            for f in urls
            if isinstance(f, dict) and f.get("name") and f.get("url")
        }
        url = by_name.get("sqlite.bin")
        if not url:
            raise LookupError(f"Model {model_name} has no sqlite.bin file available.")
        return str(url)

    def update(self, opts: Union[InferQueryOptions, Dict[str, Any]]) -> pathlib.Path:
        """Preloads or revalidates the model SQLite bundle in the local cache."""
        model_name = opts.get("model_name")
        if not model_name:
            raise I6ValidationError("infer: model_name is required")
        pkey = partitions_key(opts.get("partitions") or {})
        cache_name = f"infer-{model_name}-{pkey}-sqlite"
        url = self._sqlite_url(opts)
        return self._downloader.update(name=cache_name, url=url, min_preload_time=300.0, before_release=bootstrap_sqlite)

    def open(self, opts: Union[InferQueryOptions, Dict[str, Any]]) -> SqliteConn:
        """Downloads or revalidates the model SQLite file and returns an open connection."""
        sqlite_path = self.update(opts)
        return sqlitez.open(sqlite_path)

    def _hydrate_caches(self, conn: SqliteConn, opts: Union[InferQueryOptions, Dict[str, Any]]) -> None:
        """Interrogates the model bundle for cache dependencies and hydrates temp tables."""
        model_name = opts.get("model_name")
        params = opts.get("params")
        dataset = opts.get("dataset", "")
        partitions = opts.get("partitions") or {}

        cache_read_query = f"{model_name}-cache-read"
        try:
            deps = conn.named_json_query(cache_read_query, params=[params], ignore_if_not_exist=True)
        except Exception:
            return

        if not deps or not isinstance(deps, list):
            return

        store_id = str(partitions.get("store_id") or partitions.get("storeId") or "")
        statecache_urls = opts.get("statecache_urls") or {}
        for dep in deps:
            c_name = dep if isinstance(dep, str) else (dep.get("name") if isinstance(dep, dict) else "")
            if not c_name:
                continue

            safe_table = f"statecache_{c_name.replace('-', '_').replace('.', '_')}"
            try:
                conn.query(f"CREATE TEMP TABLE IF NOT EXISTS {safe_table} (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT)")
            except Exception:
                pass

            try:
                open_opts: Dict[str, Any] = {
                    "dataset": dataset,
                    "name": c_name,
                    "store_id": store_id,
                }
                if sqlite_url := statecache_urls.get(c_name) or (opts.get("statecache_sqlite_url") if len(deps) == 1 else None):
                    open_opts["sqlite_url"] = sqlite_url
                if service_opts := opts.get("service_options"):
                    open_opts["service_options"] = service_opts

                cache_conn = self._services.statecache.open(open_opts)
                try:
                    c_rows = cache_conn.query("SELECT * FROM statecache")
                finally:
                    cache_conn.close()

                for r in c_rows:
                    conn.query(
                        f"INSERT OR REPLACE INTO {safe_table} (id, expires, updated, data) VALUES (?, ?, ?, ?)",
                        [r.get("id"), r.get("expires"), r.get("updated"), r.get("data")],
                    )
            except Exception:
                pass

    def _reconcile_caches(
        self, opts: Dict[str, Any], telemetry_record: Dict[str, Any], conn: Optional[SqliteConn] = None
    ) -> None:
        """Executes {model_name}-cache-write on conn, the inference's connection (it reads the TEMP
        tables hydrate made there), and dispatches any computed puts/deletes. Without conn (results
        that did not come from run) it skips: a new connection would have no TEMP tables."""
        model_name = opts.get("model_name")
        if not model_name or conn is None:
            return
        try:
            write_query = f"{model_name}-cache-write"
            write_res = conn.named_json_query(write_query, params=[telemetry_record], ignore_if_not_exist=True)
            if not write_res or not isinstance(write_res, dict):
                return
            updates = write_res.get("updates") or []
            if not isinstance(updates, list):
                return

            dataset = opts.get("dataset") or telemetry_record.get("dataset") or ""
            partitions = opts.get("partitions") or telemetry_record.get("partitions") or {}
            store_id = str(partitions.get("store_id") or partitions.get("storeId") or telemetry_record.get("store_id") or "")
            service_opts = opts.get("service_options")

            for update in updates:
                if not isinstance(update, dict):
                    continue
                u_name = update.get("name")
                if not u_name:
                    continue
                puts = update.get("puts") or []
                deletes = update.get("deletes") or []
                if not puts and not deletes:
                    continue

                try:
                    self._services.apis.statecache.update(
                        req={
                            "params": {"dataset": dataset, "name": u_name},
                            "query": {"store_id": store_id},
                            "payload": {"puts": puts, "deletes": deletes},
                        },
                        opts=service_opts,
                    )
                except Exception:
                    pass
        except Exception:
            pass

    def run(self, opts: Union[InferQueryOptions, Dict[str, Any]]) -> Dict[str, Any]:
        """Runs inference: local input query -> server-side prediction -> local output query."""
        if not opts:
            raise I6ValidationError("infer: opts is required")

        model_name = opts.get("model_name")
        if not model_name:
            raise I6ValidationError("infer: model_name is required")

        dataset = opts.get("dataset")
        if not dataset:
            raise I6ValidationError("infer: dataset is required")

        event_table = opts.get("event_table")
        if not event_table:
            event_table = f"{model_name}-infer-event"

        partitions = opts.get("partitions")
        if not isinstance(partitions, dict):
            raise I6ValidationError("infer: partitions must be a dictionary")

        if opts.get("params") is None:
            raise I6ValidationError("infer: params is required")

        service_options = opts.get("service_options")
        params = opts.get("params")

        start_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        rec_id = str(uuid.uuid4())

        conn: Optional[SqliteConn] = None
        kept = False
        try:
            # 1. Download or get cached SQLite database
            sqlite_path = self.update(opts)

            # 2. Run input query to format model inputs
            query_input = f"{model_name}-input"
            query_output = f"{model_name}-output"

            # The connection stays open until select_results (see _keep_conn): closed in the
            # finally below unless it was kept.
            conn = sqlitez.open(sqlite_path)
            # Interrogate model bundle for cache dependencies and hydrate temp session tables
            self._hydrate_caches(conn, opts)

            inputs_str = conn.named_string_query(name=query_input, params=[params])
            if not inputs_str:
                raise RuntimeError(f"Input query {query_input!r} returned no inputs")

            # 3. Call server-side predict API (apitfz)
            predict_resp = self._services.apis.tf.model_predict(
                req={
                    "params": {
                        "dataset": dataset,
                        "model_name": model_name,
                        "version": partitions.get("version", ""),
                    },
                    "payload": {
                        "model_partitions": partitions,
                        "inputs": inputs_str,
                    },
                },
                opts=service_options,
            )
            if not predict_resp.ok:
                raise I6ApiError(
                    message=f"Model prediction API failed: {predict_resp.text}",
                    status=predict_resp.status,
                )

            data = predict_resp.parse() or {}
            raw_outputs = data.get("outputs", "{}")
            model_outputs = json.loads(raw_outputs) if isinstance(raw_outputs, str) else raw_outputs

            # 4. Run output query to format final ranked recommendations (?1: params, ?2: model_outputs)
            result = conn.named_json_query(name=query_output, params=[params, model_outputs])
            self._keep_conn(rec_id, conn)
            kept = True
        except Exception as exc:
            if event_table and event_table != "none":
                finished_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                telemetry_record = {
                    "id": str(uuid.uuid4()),
                    "rec_id": rec_id,
                    "dataset": dataset,
                    "store_id": partitions.get("store_id", "") if isinstance(partitions, dict) else "",
                    "model_id": model_name,
                    "model_version": str(partitions.get("version") or ""),
                    "partitions": partitions if isinstance(partitions, dict) else {},
                    "params": params,
                    "pre_select": None,
                    "post_select": None,
                    "error": {"message": str(exc)},
                    "created_at": start_time,
                    "finished_at": finished_at,
                }
                self._emitter.emit_table_event(event_table, telemetry_record, service_options)
            raise
        finally:
            if conn is not None and not kept:
                conn.close()

        pre_select_created_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        results = dict(result or {})
        results["rec_id"] = rec_id
        results["created_at"] = pre_select_created_at

        return results

    def select_results(self, opts: Dict[str, Any]) -> Dict[str, Any]:
        """Applies selection logic, dispatches telemetry, and returns final recommendation payload.

        The cache write runs on the connection run kept for opts["rec_id"], which is closed here
        in every case: the inference starts and ends on the same connection."""
        if not opts:
            raise I6ValidationError("infer: opts is required")
        conn = self._take_conn(opts.get("rec_id"))
        try:
            return self._select_results(opts, conn)
        finally:
            if conn is not None:
                conn.close()

    def _select_results(self, opts: Dict[str, Any], conn: Optional[SqliteConn]) -> Dict[str, Any]:
        """select_results on conn, run's connection (None if run kept none)."""

        callback = opts.get("select_results") or default_select_results
        if not callable(callback):
            raise TypeError("infer: select_results must be callable")

        rec_id = opts.get("rec_id")
        if not rec_id:
            raise I6ValidationError("infer: rec_id is required")

        event_table = opts.get("event_table")
        if not event_table:
            model_name_hint = opts.get("model_name") or ""
            if model_name_hint:
                event_table = f"{model_name_hint}-infer-event"

        req = opts.get("req")
        results = opts.get("results")

        req_input = (req.get("input") or {}) if isinstance(req, dict) else {}
        dataset = opts.get("dataset") or req_input.get("dataset") or ""
        model_name = opts.get("model_name") or ""
        partitions = opts.get("partitions") or {}
        model_version = str(partitions.get("version") or opts.get("model_version") or "")
        params = opts.get("params") or (req.get("params") if isinstance(req, dict) else None) or req_input.get("params", req_input)
        service_options = opts.get("service_options")

        # Determine start time (created_at)
        start_time = opts.get("created_at")
        if not start_time:
            if isinstance(results, dict) and results.get("created_at"):
                start_time = results["created_at"]
            else:
                start_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

        if isinstance(results, dict) and "created_at" not in results:
            results["created_at"] = start_time

        try:
            selected = callback(req, results)
            if selected is None:
                raise TypeError("infer: select_results must return a value")
        except Exception as exc:
            if event_table and event_table != "none":
                finished_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                telemetry_record = {
                    "id": str(uuid.uuid4()),
                    "rec_id": str(rec_id),
                    "dataset": dataset,
                    "store_id": partitions.get("store_id", "") if isinstance(partitions, dict) else "",
                    "model_id": model_name,
                    "model_version": model_version,
                    "partitions": partitions if isinstance(partitions, dict) else {},
                    "params": params,
                    "pre_select": results,
                    "post_select": None,
                    "error": {"message": str(exc)},
                    "created_at": start_time,
                    "finished_at": finished_at,
                }
                self._emitter.emit_table_event(event_table, telemetry_record, service_options)
            raise

        post_select_created_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if isinstance(selected, dict):
            if "rec_id" not in selected:
                selected["rec_id"] = str(rec_id)
            if "created_at" not in selected:
                selected["created_at"] = post_select_created_at

        finished_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

        telemetry_record = {
            "id": str(uuid.uuid4()),
            "rec_id": str(rec_id),
            "dataset": dataset,
            "store_id": partitions.get("store_id", "") if isinstance(partitions, dict) else "",
            "model_id": model_name,
            "model_version": model_version,
            "partitions": partitions if isinstance(partitions, dict) else {},
            "params": params,
            "pre_select": results,
            "post_select": selected,
            "created_at": start_time,
            "finished_at": finished_at,
        }

        if event_table and event_table != "none":
            self._emitter.emit_table_event(event_table, telemetry_record, service_options)

        self._reconcile_caches(opts, telemetry_record, conn)

        return {
            "pre_select": results,
            "post_select": selected,
            "rec_id": str(rec_id),
        }

