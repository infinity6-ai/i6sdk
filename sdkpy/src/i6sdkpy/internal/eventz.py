"""Telemetry event emitter for data lake streaming ingestion matching sdkgo/internal/eventz."""

from __future__ import annotations

import datetime
import uuid
from typing import TYPE_CHECKING, Any, Dict, Optional, Union

if TYPE_CHECKING:
    from ..invoker import ServiceOptions
    from ..services import Sdk


class Emitter:
    """Encapsulates generic telemetry event emission matching sdkgo Emitter."""

    def __init__(self, services: Sdk) -> None:
        self._services = services

    def emit_table_event(
        self,
        event_table: str,
        evt: Dict[str, Any],
        service_options: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,
    ) -> None:
        """Sends a single unified telemetry event record to the target event table stream."""
        if not event_table or event_table == "none":
            return

        dataset = evt.get("dataset", "")
        if not dataset:
            return

        path = f"/api/ingest/dataset/{dataset}/stream/{event_table}"
        try:
            invoker = self._services._invoker()
            opts_dict = {
                "labels": {
                    "token_types": "dataset",
                },
            }
            if service_options and isinstance(service_options, dict):
                opts_dict.update(service_options)
            invoker.invoke({
                "method": "POST",
                "path": path,
                "json": {"data": [evt]},
                "opts": opts_dict,
            })
        except Exception:
            # Telemetry dispatch is non-fatal matching sdkgo
            pass

    def emit_pre_select(
        self,
        event_api: str,
        dataset: str,
        model_id: str,
        model_version: str,
        partitions: Optional[Dict[str, str]],
        params: Optional[Any],
        payload: Any,
        service_options: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,
    ) -> None:
        """Sends an infer_pre_select telemetry event to the target event_api."""
        self.emit(
            event_api=event_api,
            kind="infer_pre_select",
            dataset=dataset,
            model_id=model_id,
            model_version=model_version,
            partitions=partitions,
            params=params,
            payload=payload,
            service_options=service_options,
        )

    def emit_post_select(
        self,
        event_api: str,
        dataset: str,
        model_id: str,
        model_version: str,
        partitions: Optional[Dict[str, str]],
        params: Optional[Any],
        payload: Any,
        service_options: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,
    ) -> None:
        """Sends an infer_post_select telemetry event to the target event_api."""
        self.emit(
            event_api=event_api,
            kind="infer_post_select",
            dataset=dataset,
            model_id=model_id,
            model_version=model_version,
            partitions=partitions,
            params=params,
            payload=payload,
            service_options=service_options,
        )

    def emit(
        self,
        event_api: str,
        kind: str,
        dataset: str,
        model_id: str,
        model_version: str,
        partitions: Optional[Dict[str, str]],
        params: Optional[Any],
        payload: Any,
        service_options: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,
    ) -> None:
        """Serializes and sends a generic telemetry event envelope matching sdkgo."""
        if not event_api or event_api == "none":
            return

        api_fn = None
        if hasattr(self._services, "api"):
            try:
                api_fn = self._services.api(event_api)
            except Exception:
                pass
        if api_fn is None:
            apis_obj = self._services.apis() if callable(getattr(self._services, "apis", None)) else self._services.apis
            if hasattr(apis_obj, "api"):
                try:
                    api_fn = apis_obj.api(event_api)
                except Exception:
                    pass
            if api_fn is None:
                api_fn = getattr(apis_obj, event_api, None)

        if not callable(api_fn):
            from ..exceptions import I6ValidationError

            raise I6ValidationError(f"eventz: unrecognized telemetry event api {event_api!r}")

        event_id = str(uuid.uuid4())
        created_at = (
            datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        )

        event_payload: Dict[str, Any] = {
            "id": event_id,
            "created_at": created_at,
        }
        if partitions and "store_id" in partitions:
            event_payload["store_id"] = partitions["store_id"]
        if params is not None:
            event_payload["params"] = params

        telemetry_item = {
            "model": {
                "id": str(model_id),
                "version": str(model_version),
            },
            "payload": payload,
        }
        event_payload[kind] = telemetry_item

        envelope = {
            "params": {"dataset": dataset},
            "payload": {"data": [event_payload]},
        }

        try:
            api_fn(req=envelope, opts=service_options)
        except Exception:
            # Telemetry dispatch is non-fatal matching sdkgo
            pass
