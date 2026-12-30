"""Official Infinity6 Python SDK."""

from __future__ import annotations

import pathlib
from typing import Any, Optional, Union

from .cache import Cache
from .config import (
    DEFAULT_CONFIG,
    PROD_SERV_URLS,
    SANDBOX_SERV_URLS,
    STAGING_SERV_URLS,
    Fetcher,
    SdkConfig,
    is_cloud_storage_presigned_url,
    load_config_from_env,
)
from .exceptions import (
    I6ApiError,
    I6AuthError,
    I6ConnectionError,
    I6Error,
    I6ValidationError,
)
from .grants import Grants
from .ingest import Format
from .internal import bitmapz
from .invoker import Resp, ServiceOptions
from .lowlevel import Lowlevel
from .sdkapis import (
    DashQueryOptions,
    InferRunOptions,
    IngestUploadOptions,
    UrlConfig,
    default_config,
    sandbox_config,
    staging_config,
)
from .services import Sdk
from .tokens.storage import MemoryTokenStorage, SqliteTokenStorage, TokenStorage


def create_client(
    serv_urls: Optional[dict[str, str]] = None,
    app: Optional[str] = None,
    timeout: Optional[float] = None,
    storage: Optional[Union[str, pathlib.Path, TokenStorage]] = None,
    cache_dir: Optional[Union[str, pathlib.Path]] = None,
) -> Sdk:
    """Convenience factory function creating an Sdk client."""
    cfg = load_config_from_env()
    if serv_urls is not None:
        cfg.serv_urls.update(serv_urls)
    if app is not None:
        cfg.app = app
    if timeout is not None:
        cfg.timeout = timeout
    if storage is not None:
        cfg.storage = storage
    if cache_dir is not None:
        cfg.cache_dir = cache_dir
    return Sdk(cfg)


__all__ = [
    "Sdk",
    "Lowlevel",
    "Cache",
    "SdkConfig",
    "Format",
    "UrlConfig",
    "default_config",
    "sandbox_config",
    "staging_config",
    "InferRunOptions",
    "DashQueryOptions",
    "IngestUploadOptions",
    "DEFAULT_CONFIG",
    "PROD_SERV_URLS",
    "STAGING_SERV_URLS",
    "SANDBOX_SERV_URLS",
    "load_config_from_env",
    "create_client",
    "Fetcher",
    "is_cloud_storage_presigned_url",
    "I6Error",
    "I6ApiError",
    "I6AuthError",
    "I6ConnectionError",
    "I6ValidationError",
    "Resp",
    "ServiceOptions",
    "TokenStorage",
    "MemoryTokenStorage",
    "SqliteTokenStorage",
    "Grants",
    "bitmapz",
]
