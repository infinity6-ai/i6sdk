"""Dash client for executing dashboard analytical queries on SQLite files."""

from __future__ import annotations

import pathlib
from typing import TYPE_CHECKING, Any, Dict, Optional, TypedDict, Union

if TYPE_CHECKING:
    from ..invoker import ServiceOptions
    from ..services import Sdk

from ..exceptions import I6ApiError, I6ValidationError
from ..infer.infer import partitions_key
from ..internal.downloader import Downloader
from ..internal.fs import Fs
from ..internal.sqlitez import bootstrap_sqlite, sqlitez


class DashQueryOptions(TypedDict, total=False):
    """Execution options for Dash queries."""

    dataset: str
    dash_name: str
    table: Optional[str]
    partitions: Optional[Dict[str, str]]
    params: Optional[Dict[str, Any]]
    sqlite_url: Optional[str]
    service_options: Optional[Union[ServiceOptions, Dict[str, Any]]]


def partition_path(partitions: Optional[Dict[str, str]]) -> str:
    """Builds a canonical hive partition path (e.g. k1=v1/k2=v2) sorted by key."""
    if not partitions:
        return ""
    keys = sorted(partitions.keys())
    return "/".join(f"{k}={partitions[k]}" for k in keys)


class Dash:
    """Dashboard analytics client querying pre-aggregated SQLite bundles."""

    def __init__(
        self,
        services: Sdk,
        fs: Optional[Fs] = None,
        downloader: Optional[Downloader] = None,
    ) -> None:
        self._services = services
        self._fs = fs or Fs()
        self._downloader = downloader or Downloader(self._fs, fetcher=services.config().fetcher)

    def _sqlite_url(self, opts: Union[DashQueryOptions, Dict[str, Any]]) -> str:
        """Finds where the dash sqlite is: signed URL from dsz_signed_url or direct URL."""
        if direct_url := opts.get("sqlite_url"):
            return direct_url

        dataset = opts.get("dataset", "")
        dash_name = opts.get("dash_name", "")
        table = opts.get("table")
        if not table:
            raise I6ValidationError("table is required")
        if not dataset:
            raise I6ValidationError("dataset is required")
        partitions = opts.get("partitions") or {}
        part_str = partition_path(partitions)
        path_str = f"i6tb://{table}/{part_str}/sqlite.bin" if part_str else f"i6tb://{table}/sqlite.bin"

        resp = self._services.apis.dataset.signed_url_create(
            req={
                "params": {"dataset": dataset},
                "payload": {
                    "paths": [
                        {"method": "GET", "path": path_str}
                    ]
                },
            },
            opts=opts.get("service_options"),
        )
        if not resp.ok:
            raise I6ApiError(
                message=f"dash: the api gave no sqlite.bin file: {resp.text}",
                status=resp.status,
                code=(resp.error or {}).get("code", "bad_request"),
            )
        data = resp.parse() or {}
        urls = data.get("urls") or []
        first_url = urls[0].get("url") if urls else None
        if not first_url:
            raise LookupError(f"dash: the api gave no sqlite.bin file for {dash_name}: empty answer")
        return str(first_url)

    def query(self, opts: Union[DashQueryOptions, Dict[str, Any]]) -> Any:
        """Downloads the dash sqlite, executes named query dash-{dash_name}, and returns result."""
        dash_name = opts.get("dash_name")
        if not dash_name:
            raise I6ValidationError("dash_name is required")

        table = opts.get("table")
        if not table:
            raise I6ValidationError("table is required")

        dataset = opts.get("dataset")
        if not dataset:
            raise I6ValidationError("dataset is required")

        pkey = partitions_key(opts.get("partitions") or {})
        cache_name = f"{dataset}-{table}-{pkey}-sqlite"

        sqlite_path = self._downloader.get_fresh(name=cache_name, min_preload_time=300.0)
        if sqlite_path is None:
            url = self._sqlite_url(opts)
            service_opts = opts.get("service_options") or {}
            fetcher = service_opts.get("fetcher") or opts.get("fetcher")
            sqlite_path = self._downloader.update(
                name=cache_name,
                url=url,
                min_preload_time=300.0,
                before_release=bootstrap_sqlite,
                fetcher=fetcher,
            )

        with sqlitez.open(sqlite_path) as conn:
            params = opts.get("params")
            query_params = [] if params is None else [params]
            return conn.named_json_query(name=dash_name, params=query_params)

    def run(self, opts: Union[DashQueryOptions, Dict[str, Any]]) -> Any:
        """Executes analytical query matching sdkgo Client.Run."""
        return self.query(opts)
