"""Conditional HTTP downloader matching sdkweb's Downloader with versioned ETag caching."""

from __future__ import annotations

import datetime
import pathlib
import threading
import time
import urllib.error
import urllib.request
from typing import Any, Callable, Dict, Optional, Tuple

from .fs import FileRef, Fs


class Downloader:
    """Downloads remote files into the versioned file store matching sdkweb's Downloader."""

    def __init__(
        self,
        fs: Optional[Fs] = None,
        fetcher: Optional[Callable[..., Tuple[int, Dict[str, str], Any]]] = None,
    ) -> None:
        self.fs = fs or Fs()
        self.fetcher = fetcher
        self._lock = threading.Lock()

    def wipe(self) -> None:
        """Unconditionally clears all cached files from the underlying Fs store."""
        self.fs.wipe()

    def get_fresh(
        self,
        name: str,
        min_preload_time: float = 300.0,
    ) -> Optional[pathlib.Path]:
        """Returns the cached path if present and checked within min_preload_time seconds."""
        current = self.fs.get(name)
        if min_preload_time is not None and current is not None:
            last_checked = 0.0
            if current.checked_at:
                try:
                    dt = datetime.datetime.fromisoformat(current.checked_at.replace("Z", "+00:00"))
                    last_checked = dt.timestamp()
                except Exception:
                    pass
            age = time.time() - last_checked
            if age < min_preload_time:
                return self.fs.resolve(name, current.version)
        return None

    def update(
        self,
        name: str,
        url: str,
        min_preload_time: Optional[float] = None,
        timeout: float = 60.0,
        before_release: Optional[Callable[[pathlib.Path], None]] = None,
        headers: Optional[Dict[str, str]] = None,
        fetcher: Optional[Callable[..., Tuple[int, Dict[str, str], Any]]] = None,
    ) -> pathlib.Path:
        """Downloads or updates the named file, returning the local Path."""
        current = self.fs.get(name)
        if current and min_preload_time is not None and min_preload_time > 0:
            last_checked = 0.0
            if current.checked_at:
                try:
                    dt = datetime.datetime.fromisoformat(current.checked_at.replace("Z", "+00:00"))
                    last_checked = dt.timestamp()
                except Exception:
                    pass
            age = time.time() - last_checked
            if age < min_preload_time:
                return self.fs.resolve(name, current.version)

        effective_fetcher = fetcher if fetcher is not None else self.fetcher
        return self._fetch_and_update(
            name, url, current, timeout=timeout, before_release=before_release, headers=headers, fetcher=effective_fetcher
        )

    def _fetch_and_update(
        self,
        name: str,
        url: str,
        current: Optional[FileRef],
        timeout: float = 60.0,
        before_release: Optional[Callable[[pathlib.Path], None]] = None,
        headers: Optional[Dict[str, str]] = None,
        fetcher: Optional[Callable[..., Tuple[int, Dict[str, str], Any]]] = None,
    ) -> pathlib.Path:
        req_headers: Dict[str, str] = {
            "User-Agent": "i6sdkpy/0.0.1",
        }
        if headers:
            req_headers.update(headers)
        if current and current.etag:
            req_headers["If-None-Match"] = current.etag

        new_ref: Optional[FileRef] = None
        if fetcher is not None:
            try:
                resp_status, resp_headers_raw, resp_body = fetcher(url, "GET", req_headers, None, timeout)
                resp_headers = {k.lower(): v for k, v in resp_headers_raw.items()}
                if resp_status == 304 and current:
                    self.fs.touch(name)
                    return self.fs.resolve(name, current.version)
                if resp_status < 200 or resp_status >= 300:
                    raise RuntimeError(f"Download failed for {name} ({url}): HTTP {resp_status}")

                resp_etag = resp_headers.get("etag") or ""
                new_ref = self.fs.create(name, etag=resp_etag)
                target_path = self.fs.resolve(name, new_ref.version)
                tmp_path = target_path.with_suffix(".tmp")

                body_bytes = resp_body.encode("utf-8") if isinstance(resp_body, str) else bytes(resp_body)
                with open(tmp_path, "wb") as f:
                    f.write(body_bytes)
                tmp_path.replace(target_path)

                released = self.fs.release(name, new_ref.version, before_release=before_release)
                return self.fs.resolve(name, released.version)
            except Exception as e:
                if new_ref:
                    self.fs.discard(name, new_ref.version)
                if current:
                    return self.fs.resolve(name, current.version)
                raise RuntimeError(f"Download failed for {name} ({url}): {e}") from e

        req = urllib.request.Request(url=url, headers=req_headers, method="GET")

        new_ref: Optional[FileRef] = None
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                resp_etag = resp.headers.get("etag") or resp.headers.get("ETag") or ""
                new_ref = self.fs.create(name, etag=resp_etag)
                target_path = self.fs.resolve(name, new_ref.version)
                tmp_path = target_path.with_suffix(".tmp")

                with open(tmp_path, "wb") as f:
                    while chunk := resp.read(65536):
                        f.write(chunk)
                tmp_path.replace(target_path)

                released = self.fs.release(name, new_ref.version, before_release=before_release)
                return self.fs.resolve(name, released.version)

        except urllib.error.HTTPError as e:
            if e.code == 304 and current:
                self.fs.touch(name)
                return self.fs.resolve(name, current.version)
            if new_ref:
                self.fs.discard(name, new_ref.version)
            if current:
                return self.fs.resolve(name, current.version)
            raise RuntimeError(f"Download failed for {name} ({url}): HTTP {e.code}") from e
        except Exception as e:
            if new_ref:
                self.fs.discard(name, new_ref.version)
            if current:
                return self.fs.resolve(name, current.version)
            raise RuntimeError(f"Download failed for {name} ({url}): {e}") from e
