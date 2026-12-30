"""Central service container managing all SDK client instances."""

from __future__ import annotations

from typing import Any, Dict, Optional, Union

import pathlib

from .auth.auth import Auth
from .cache import Cache
from .config import DEFAULT_CONFIG, SdkConfig
from .dash.dash import Dash
from .grants import Grants
from .infer.infer import Infer
from .ingest.ingest import Ingest
from .internal import bitmapz
from .internal.downloader import Downloader
from .internal.fs import Fs
from .invoker import Invoker
from .lowlevel import Lowlevel
from .sdkapis.apis import Apis
from .sdkapis.sdkfuncs import Product
from .statecache.statecache import Statecache
from .tokens.storage import SqliteTokenStorage
from .tokens.tokens import Tokens


class Sdk:
    """Service container orchestrating configuration and sub-clients."""

    bitmapz = bitmapz
    Grants = Grants

    def __init__(self, config: Optional[Union[SdkConfig, Dict[str, Any]]] = None) -> None:
        if isinstance(config, SdkConfig):
            self._config = config
        elif isinstance(config, dict):
            # Map SdkConfig dictionary (with "urls") to internal SdkConfig
            urls = config.get("urls") if isinstance(config.get("urls"), dict) else None
            serv_urls = {
                "decsuite": urls.get("decsuite", DEFAULT_CONFIG.serv_urls.get("decsuite", "")) if urls else DEFAULT_CONFIG.serv_urls.get("decsuite", ""),
                "tfinfer": urls.get("tfinfer", DEFAULT_CONFIG.serv_urls.get("tfinfer", "")) if urls else DEFAULT_CONFIG.serv_urls.get("tfinfer", ""),
                "userz": urls.get("userz", DEFAULT_CONFIG.serv_urls.get("userz", "")) if urls else DEFAULT_CONFIG.serv_urls.get("userz", ""),
            }
            cache_dir = config.get("cache_url") or config.get("cache_dir")
            self._config = SdkConfig(serv_urls=serv_urls, cache_dir=cache_dir)
        else:
            self._config = DEFAULT_CONFIG

        self._auth_inst: Optional[Auth] = None
        self._tokens_inst: Optional[Tokens] = None
        self._apis_inst: Optional[Apis] = None
        self._product_inst: Optional[Product] = None
        self._fs_inst: Optional[Fs] = None
        self._downloader_inst: Optional[Downloader] = None
        self._infer_inst: Optional[Infer] = None
        self._dash_inst: Optional[Dash] = None
        self._ingest_inst: Optional[Ingest] = None
        self._cache_inst: Optional[Cache] = None
        self._statecache_inst: Optional[Statecache] = None

    def config(self) -> SdkConfig:
        """Returns the active SDK configuration."""
        return self._config

    def set_config(self, config: Union[SdkConfig, Dict[str, Any]]) -> None:
        """Updates the active SDK configuration."""
        if isinstance(config, SdkConfig):
            self._config = config
        elif isinstance(config, dict):
            for k, v in config.items():
                if hasattr(self._config, k):
                    setattr(self._config, k, v)
        # Invalidate cached services that depend on config
        self._fs_inst = None
        self._downloader_inst = None
        self._infer_inst = None
        self._dash_inst = None
        self._statecache_inst = None

    def _fs(self) -> Fs:
        """Returns the shared local filesystem cache manager (internal engine)."""
        if self._fs_inst is None:
            self._fs_inst = Fs(base_dir=self._config.cache_dir)
        return self._fs_inst

    def _downloader(self) -> Downloader:
        """Returns the shared file downloader (internal engine)."""
        if self._downloader_inst is None:
            self._downloader_inst = Downloader(self._fs(), fetcher=self._config.fetcher)
        return self._downloader_inst

    def _invoker(self) -> Invoker:
        """Returns an Invoker instance for executing HTTP requests (internal transport)."""
        return Invoker(self)

    def _infer(self) -> Infer:
        """Returns the Infer ML prediction engine (internal engine)."""
        if self._infer_inst is None:
            self._infer_inst = Infer(self, fs=self._fs(), downloader=self._downloader())
        return self._infer_inst

    def _dash(self) -> Dash:
        """Returns the Dash SQLite analytics query engine (internal engine)."""
        if self._dash_inst is None:
            self._dash_inst = Dash(self, fs=self._fs(), downloader=self._downloader())
        return self._dash_inst

    def auth(self) -> Auth:
        """Returns the Authentication client."""
        if self._auth_inst is None:
            self._auth_inst = Auth(self)
        return self._auth_inst

    def tokens(self) -> Tokens:
        """Returns the Token management client."""
        if self._tokens_inst is None:
            storage = self._config.storage
            if isinstance(storage, (str, pathlib.Path)):
                storage = SqliteTokenStorage(storage)
            self._tokens_inst = Tokens(self, storage=storage)
        return self._tokens_inst

    def ingest(self) -> Ingest:
        """Returns the Ingest client."""
        if self._ingest_inst is None:
            self._ingest_inst = Ingest(self)
        return self._ingest_inst

    def _cache(self) -> Cache:
        """Returns the internal Cache management client."""
        if self._cache_inst is None:
            self._cache_inst = Cache(self._downloader())
        return self._cache_inst

    def _statecache(self) -> Statecache:
        """Returns the internal Statecache SQLite management client."""
        if self._statecache_inst is None:
            self._statecache_inst = Statecache(self, fs=self._fs(), downloader=self._downloader())
        return self._statecache_inst

    @property
    def statecache(self) -> Statecache:
        """Returns the Statecache SQLite bundle client."""
        return self._statecache()

    def sign_url(
        self,
        method: str,
        path_or_url: str,
        query: Optional[Union[str, Dict[str, Any]]] = None,
        dataset: Optional[str] = None,
        ttl_seconds: int = 300,
    ) -> str:
        """Generates a pre-signed URL with ?i6sig=... using active dataset credentials."""
        return self.tokens().sign_url(
            method=method,
            path_or_url=path_or_url,
            query=query,
            dataset=dataset,
            ttl_seconds=ttl_seconds,
        )

    def sign_request(
        self,
        method: str,
        path_or_url: str,
        body_bytes: Optional[bytes] = None,
        query: Optional[Union[str, Dict[str, Any]]] = None,
        dataset: Optional[str] = None,
        ttl_seconds: int = 300,
        unsigned_body: Optional[bool] = None,
    ) -> Dict[str, str]:
        """Signs an HTTP request and returns headers map containing {'X-I6-Signature': '<signature>'}."""
        return self.tokens().sign_request(
            method=method,
            path_or_url=path_or_url,
            body_bytes=body_bytes,
            query=query,
            dataset=dataset,
            ttl_seconds=ttl_seconds,
            unsigned_body=unsigned_body,
        )

    @property
    def apis(self) -> Apis:
        """Returns the generated low-level APIs client."""
        if self._apis_inst is None:
            self._apis_inst = Apis(self)
        return self._apis_inst

    def api(self, id: str) -> Any:
        """Retrieves an API endpoint callable by its string identifier matching sdkgo."""
        return self.apis.api(id)

    @property
    def product(self) -> Product:
        """Returns the Product domain workflows container."""
        if self._product_inst is None:
            self._product_inst = Product(self)
        return self._product_inst

    @property
    def lowlevel(self) -> Lowlevel:
        """Returns the Lowlevel namespace for low-level engines and tools."""
        return Lowlevel(self)


__all__ = ["Sdk"]

