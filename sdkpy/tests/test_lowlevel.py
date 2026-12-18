"""Unit tests for the Lowlevel service container in sdkpy."""

from __future__ import annotations

import unittest

from i6sdkpy import Lowlevel, Sdk, create_client


class TestLowlevel(unittest.TestCase):
    """Verifies that the lowlevel namespace exposes all internal engines."""

    def setUp(self) -> None:
        self.sdk: Sdk = create_client()

    def test_lowlevel_instance(self) -> None:
        lowlevel = self.sdk.lowlevel
        self.assertIsInstance(lowlevel, Lowlevel)

    def test_lowlevel_infer(self) -> None:
        self.assertIs(self.sdk.lowlevel.infer, self.sdk._infer())

    def test_lowlevel_dash(self) -> None:
        self.assertIs(self.sdk.lowlevel.dash, self.sdk._dash())

    def test_lowlevel_downloader(self) -> None:
        self.assertIs(self.sdk.lowlevel.downloader, self.sdk._downloader())

    def test_lowlevel_fs(self) -> None:
        self.assertIs(self.sdk.lowlevel.fs, self.sdk._fs())

    def test_lowlevel_cache(self) -> None:
        self.assertIs(self.sdk.lowlevel.cache, self.sdk._cache())


if __name__ == "__main__":
    unittest.main()
