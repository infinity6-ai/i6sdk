"""Cache client for managing local SDK cached files and SQLite bundles."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .internal.downloader import Downloader


class Cache:
    """Manages the local filesystem cache for downloaded SQLite bundles and assets."""

    def __init__(self, downloader: Downloader) -> None:
        self._downloader = downloader

    def __call__(self) -> "Cache":
        return self

    def wipe(self) -> None:
        """Unconditionally removes all cached assets across all datasets from the filesystem store."""
        self._downloader.wipe()

    def path(self) -> str:
        """Returns the local filesystem path of the cache store directory."""
        return str(self._downloader.fs.base_dir)
