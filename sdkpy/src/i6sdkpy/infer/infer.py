"""Inference client running local SQLite queries and server-side model evaluation."""

from __future__ import annotations

import datetime
import json
import pathlib
import time
import uuid
from typing import (
    TYPE_CHECKING,
    Any,
    Callable,
    Dict,
    List,
    Optional,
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
from ..internal.sqlitez import bootstrap_sqlite, sqlitez


class InferQueryOptions(TypedDict, total=False):
    """Options for model inference queries."""

    dataset: str
    model_name: str
    partitions: Optional[Dict[str, str]]
    params: Optional[Dict[str, Any]]
    event_table: Optional[str]
    max_results: Optional[int]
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

        max_results = opts.get("max_results")
        if max_results is None and isinstance(params, dict):
            max_results = params.get("max_results")
        if max_results is None:
            max_results = 20
        if not isinstance(max_results, int) or max_results <= 0:
            raise I6ValidationError("infer: max_results must be a positive integer")

        start_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        rec_id = str(uuid.uuid4())

        try:
            # 1. Download or get cached SQLite database
            sqlite_path = self.update(opts)

            # 2. Run input query to format model inputs
            query_input = f"{model_name}-input"
            query_output = f"{model_name}-output"

            with sqlitez.open(sqlite_path) as conn:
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

                # 4. Run output query to format final ranked recommendations
                result = conn.named_json_query(name=query_output, params=[model_outputs, max_results])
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
                try:
                    self._emitter.emit_table_event(event_table, telemetry_record, service_options)
                except Exception:
                    pass
            raise

        pre_select_created_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        results = dict(result or {})
        results["rec_id"] = rec_id
        results["created_at"] = pre_select_created_at

        return results

    def select_results(self, opts: Dict[str, Any]) -> Dict[str, Any]:
        """Applies selection logic, dispatches telemetry, and returns final recommendation payload."""
        if not opts:
            raise I6ValidationError("infer: opts is required")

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
                try:
                    self._emitter.emit_table_event(event_table, telemetry_record, service_options)
                except Exception:
                    pass
            raise

        post_select_created_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if isinstance(selected, dict):
            if "rec_id" not in selected:
                selected["rec_id"] = str(rec_id)
            if "created_at" not in selected:
                selected["created_at"] = post_select_created_at

        finished_at = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

        if event_table and event_table != "none":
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
            self._emitter.emit_table_event(event_table, telemetry_record, service_options)

        return selected

