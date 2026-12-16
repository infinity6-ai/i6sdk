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
    event_api: Optional[str]
    limit: Optional[int]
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

    def _send_rec_event(
        self,
        dataset: str,
        model_name: str,
        model_version: str,
        kind: str,
        payload: Any,
        event_api: str,
        partitions: Optional[Dict[str, str]] = None,
        params: Optional[Any] = None,
        service_options: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,
    ) -> None:
        """Sends a recommendation telemetry event (infer_pre_select or infer_post_select) to the data lake."""
        self._emitter.emit(
            event_api=event_api,
            kind=kind,
            dataset=dataset,
            model_id=model_name,
            model_version=model_version,
            partitions=partitions,
            params=params,
            payload=payload,
            service_options=service_options,
        )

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
        event_api = opts.get("event_api")
        if not event_table and not event_api:
            event_table = f"{model_name}-infer-event"
        if event_api and event_api != "none" and not callable(getattr(self._services.apis(), event_api, None)):
            raise I6ValidationError(f"infer: unknown event_api {event_api!r}")

        partitions = opts.get("partitions")
        if not isinstance(partitions, dict):
            raise I6ValidationError("infer: partitions must be a dictionary")

        if opts.get("params") is None:
            raise I6ValidationError("infer: params is required")

        limit = opts.get("limit", 20)
        if limit is not None and (not isinstance(limit, int) or limit <= 0):
            raise I6ValidationError("infer: limit must be a positive integer")

        service_options = opts.get("service_options")
        params = opts.get("params")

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
            result = conn.named_json_query(name=query_output, params=[model_outputs, limit])

        rec_id = str(uuid.uuid4())
        results = dict(result or {})
        results["rec_id"] = rec_id

        # 5. Dispatch infer_pre_select telemetry event if event_api configured
        if event_api and event_api != "none":
            self._send_rec_event(
                dataset=dataset,
                model_name=model_name,
                model_version=str(partitions.get("version", "")),
                kind="infer_pre_select",
                payload=results,
                event_api=event_api,
                partitions=partitions,
                params=params,
                service_options=service_options,
            )

        return results

    def select_results(self, opts: Dict[str, Any]) -> Dict[str, Any]:
        """Applies selection logic, dispatches infer_post_select telemetry, and returns final recommendation payload."""
        if not opts:
            raise I6ValidationError("infer: opts is required")

        callback = opts.get("select_results") or default_select_results
        if not callable(callback):
            raise TypeError("infer: select_results must be callable")

        rec_id = opts.get("rec_id")
        if not rec_id:
            raise I6ValidationError("infer: rec_id is required")

        event_table = opts.get("event_table")
        event_api = opts.get("event_api")
        if not event_table and not event_api:
            model_name_hint = opts.get("model_name") or ""
            if model_name_hint:
                event_table = f"{model_name_hint}-infer-event"
        if event_api and event_api != "none" and not callable(getattr(self._services.apis(), event_api, None)):
            raise I6ValidationError(f"infer: unknown event_api {event_api!r}")

        req = opts.get("req")
        results = opts.get("results")

        selected = callback(req, results)
        if selected is None:
            raise TypeError("infer: select_results must return a value")

        if isinstance(selected, dict) and "rec_id" not in selected:
            selected["rec_id"] = str(rec_id)

        req_input = (req.get("input") or {}) if isinstance(req, dict) else {}
        dataset = opts.get("dataset") or req_input.get("dataset") or ""
        model_name = opts.get("model_name") or ""
        partitions = opts.get("partitions") or {}
        model_version = str(partitions.get("version") or opts.get("model_version") or "")
        params = opts.get("params") or (req.get("params") if isinstance(req, dict) else None) or req_input.get("params", req_input)
        service_options = opts.get("service_options")

        if event_table and event_table != "none":
            telemetry_record = {
                "id": str(uuid.uuid4()),
                "rec_id": str(rec_id),
                "dataset": dataset,
                "store_id": partitions.get("store_id", ""),
                "model_id": model_name,
                "model_version": model_version,
                "partitions": partitions,
                "params": params,
                "pre_select": results,
                "post_select": selected,
                "created_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            self._emitter.emit_table_event(event_table, telemetry_record, service_options)
        elif event_api and event_api != "none":
            self._send_rec_event(
                dataset=dataset,
                model_name=model_name,
                model_version=model_version,
                kind="infer_post_select",
                payload=selected,
                event_api=event_api,
                partitions=partitions,
                params=params,
                service_options=service_options,
            )

        return selected

