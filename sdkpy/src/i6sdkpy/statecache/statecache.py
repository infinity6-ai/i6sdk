"""Statecache client for retrieving and querying state cache SQLite databases."""

from __future__ import annotations

import pathlib
from typing import TYPE_CHECKING, Any, Dict, Optional, TypedDict, Union

if TYPE_CHECKING:
    from ..services import Sdk

from ..exceptions import I6ValidationError
from ..internal.downloader import Downloader
from ..internal.fs import Fs
from ..internal.sqlitez import bootstrap_sqlite, SqliteConn, sqlitez


class StatecacheGetSqliteOptions(TypedDict, total=False):
    """Options for retrieving and opening a state cache SQLite database."""

    dataset: str
    name: str
    store_id: Union[str, int]
    min_preload_time: Optional[float]
    sqlite_url: Optional[str]
    service_options: Optional[Dict[str, Any]]
    fetcher: Optional[Any]


class Statecache:
    """Client for retrieving and querying state cache SQLite databases."""

    def __init__(
        self,
        services: Sdk,
        fs: Optional[Fs] = None,
        downloader: Optional[Downloader] = None,
    ) -> None:
        self._services = services
        self._fs = fs or Fs()
        self._downloader = downloader or Downloader(self._fs, fetcher=services.config().fetcher)

    def path(self, opts: Union[StatecacheGetSqliteOptions, Dict[str, Any]]) -> pathlib.Path:
        """Resolves, downloads/validates, and returns the local path to the SQLite bundle."""
        dataset = str(opts.get("dataset") or "")
        name = str(opts.get("name") or "")
        store_id = str(opts.get("store_id") or "")

        if not dataset:
            raise I6ValidationError("statecache: dataset is required")
        if not name:
            raise I6ValidationError("statecache: name is required")
        if not store_id:
            raise I6ValidationError("statecache: store_id is required")

        cache_name = f"{dataset}-{store_id}-{name}-sqlite"
        min_preload = opts.get("min_preload_time", 300.0)

        fresh = self._downloader.get_fresh(cache_name, min_preload_time=min_preload)
        if fresh is not None:
            return fresh

        url = opts.get("sqlite_url")
        headers: Dict[str, str] = {}
        if not url:
            decsuite_url = self._services.config().serv_urls.get("decsuite", "")
            url = f"{decsuite_url}/api/statecache/dataset/{dataset}/statecache/{name}/sqlite?store_id={store_id}"

            token = self._services.tokens().get_valid_dataset_access_token(dataset)
            if token:
                headers["Authorization"] = f"Bearer {token}"

        service_opts = opts.get("service_options") or {}
        fetcher = service_opts.get("fetcher") or opts.get("fetcher") or self._services.config().fetcher

        return self._downloader.update(
            name=cache_name,
            url=url,
            min_preload_time=min_preload,
            before_release=bootstrap_sqlite,
            headers=headers,
            fetcher=fetcher,
        )

    def open(self, opts: Union[StatecacheGetSqliteOptions, Dict[str, Any]]) -> SqliteConn:
        """Resolves, downloads, and returns an active SqliteConn to the state cache bundle."""
        p = self.path(opts)
        return sqlitez.open(p)

    def get_sqlite(self, opts: Union[StatecacheGetSqliteOptions, Dict[str, Any]]) -> SqliteConn:
        """Alias for open(), returning an active SqliteConn."""
        return self.open(opts)
