"""Lowlevel service container for internal engines and low-level tools."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .cache import Cache
    from .dash.dash import Dash
    from .infer.infer import Infer
    from .internal.downloader import Downloader
    from .internal.fs import Fs
    from .services import Sdk
    from .statecache.statecache import Statecache


class Lowlevel:
    """Lowlevel services container.

    WARNING: Calls under this namespace are fully functional and documented,
    but do NOT provide backwards compatibility guarantees. Breaking changes
    may occur in any minor or patch release.
    """

    def __init__(self, sdk: Sdk) -> None:
        self._sdk = sdk

    @property
    def infer(self) -> Infer:
        """Returns the ML recommendation inference client (LOWLEVEL)."""
        return self._sdk._infer()

    @property
    def dash(self) -> Dash:
        """Returns the analytical SQLite dashboard query client (LOWLEVEL)."""
        return self._sdk._dash()

    @property
    def downloader(self) -> Downloader:
        """Returns the internal versioned file downloader (LOWLEVEL)."""
        return self._sdk._downloader()

    @property
    def fs(self) -> Fs:
        """Returns the internal versioned filesystem cache store (LOWLEVEL)."""
        return self._sdk._fs()

    @property
    def cache(self) -> Cache:
        """Returns the cache management client (LOWLEVEL)."""
        return self._sdk._cache()

    @property
    def statecache(self) -> Statecache:
        """Returns the state cache SQLite management client (LOWLEVEL)."""
        return self._sdk._statecache()
