"""Profile and client configuration resolution for sdkpy E2E tests."""

from __future__ import annotations

import json
import os
import pathlib
from typing import Any, Dict, Optional

import i6sdkpy
from i6sdkpy.sdkapis import default_config, sandbox_config, staging_config


def resolve_profile_dir(profile: str) -> pathlib.Path:
    """Resolves the configuration directory for a given CLI profile."""
    base_dir_env = os.environ.get("I6_CONFIG_DIR") or os.environ.get("I6_CLI_CONFIG_DIR")
    if base_dir_env:
        base_dir = pathlib.Path(base_dir_env).expanduser().resolve()
    else:
        base_dir = pathlib.Path.home() / ".config" / "i6"
    return base_dir / profile


def create_e2e_client(
    profile: Optional[str] = None,
    cache_dir: Optional[str] = None,
) -> i6sdkpy.Sdk:
    """Creates an i6sdkpy client configured with the credentials of the specified CLI profile."""
    active_profile = profile or os.environ.get("I6_CLI_CONFIG_PROFILE") or "sandbox"
    profile_dir = resolve_profile_dir(active_profile)

    if not profile_dir.is_dir():
        raise FileNotFoundError(f"CLI profile directory not found: {profile_dir}")

    tokens_db = profile_dir / "tokens.db"
    if not tokens_db.is_file():
        raise FileNotFoundError(f"Token storage not found for profile {active_profile!r}: {tokens_db}")

    # Start from known preset URLs
    preset_name = active_profile.lower()
    if preset_name == "sandbox":
        cfg = sandbox_config()
    elif preset_name == "staging":
        cfg = staging_config()
    else:
        cfg = default_config()

    serv_urls: Dict[str, str] = dict(cfg.get("urls") or {})

    # Override URLs and dataset from config.json if present
    config_json_path = profile_dir / "config.json"
    if config_json_path.is_file():
        try:
            with open(config_json_path, "r", encoding="utf-8") as f:
                c: Dict[str, Any] = json.load(f)
                if c.get("decsuite_url"):
                    serv_urls["decsuite"] = str(c["decsuite_url"])
                if c.get("tfinfer_url"):
                    serv_urls["tfinfer"] = str(c["tfinfer_url"])
                if c.get("userz_url"):
                    serv_urls["userz"] = str(c["userz_url"])
        except Exception as e:
            print(f"Warning: Failed to read {config_json_path}: {e}")

    active_cache_dir = cache_dir or str(profile_dir / "sdkpy_cache")

    return i6sdkpy.create_client(
        serv_urls=serv_urls,
        storage=str(tokens_db),
        cache_dir=active_cache_dir,
    )
