"""Telemetry event emitter for data lake streaming ingestion matching sdkgo/internal/eventz."""

from __future__ import annotations

import datetime
import logging
import uuid
from typing import TYPE_CHECKING, Any, Dict, Optional, Union

if TYPE_CHECKING:
    from ..invoker import ServiceOptions
    from ..services import Sdk

logger = logging.getLogger("i6sdkpy.eventz")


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
            opts_dict : dict = {
                "labels": {
                    "token_types": "dataset",
                },
            }
            if service_options and isinstance(service_options, dict):
                opts_dict.update(service_options)
            status, _headers, _text = invoker.invoke({
                "method": "POST",
                "path": path,
                "json": {"data": [evt]},
                "opts": opts_dict,
            })
            if status >= 300:
                logger.debug("telemetry event rejected: table=%s status=%d", event_table, status)
        except Exception as err:
            logger.debug("telemetry event failed: table=%s error=%s", event_table, err)
