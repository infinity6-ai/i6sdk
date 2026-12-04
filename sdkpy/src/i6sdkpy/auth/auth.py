"""Authentication client for i6 SDK using Python Standard Library."""

from __future__ import annotations

import base64
import hashlib
import secrets
import time
from typing import TYPE_CHECKING, Any, Dict, Optional, TypedDict

if TYPE_CHECKING:
    from ..services import Sdk

from ..exceptions import I6AuthError
from ..sdkapis.types import apiUserAuthDeviceCodeCreateRespPayload, apiUserAuthMeGetRespPayload
from ..tokens.tokens import UserToken

AuthPayload = apiUserAuthMeGetRespPayload
DeviceCodeFlow = apiUserAuthDeviceCodeCreateRespPayload


def generate_code_verifier(length: int = 64) -> str:
    """Generates an RFC 7636 PKCE code verifier."""
    return secrets.token_urlsafe(length)[:length]


def generate_code_challenge(verifier: str) -> str:
    """Generates an RFC 7636 S256 PKCE code challenge from a verifier."""
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")


class Auth:
    """Authentication client handling login, sign-up, device flow, and token rotation."""

    def __init__(self, services: Sdk) -> None:
        self._services = services

    def userz_base_url(self) -> str:
        """Resolves the userz authentication base URL."""
        config = self._services.config()
        if serv_urls := config.serv_urls:
            if "userz" in serv_urls:
                return serv_urls["userz"]
        if config.userz_url:
            return config.userz_url
        return config.serv_urls.get("decsuite", "")

    def get_valid_access_token(self, skew_seconds: float = 30.0) -> Optional[str]:
        """Retrieves a guaranteed-valid user access token string, silently refreshing if expired."""
        return self._services.tokens().get_valid_access_token(skew_seconds)

    def me(self) -> Optional[AuthPayload]:
        """Fetches current authenticated user profile, or None if no user is logged in."""
        if not self.get_valid_access_token():
            return None

        resp = self._services.apis.user.auth_me_get()
        if not resp.ok:
            if resp.status == 401:
                return None
            raise I6AuthError(f"Failed to fetch user profile ({resp.status}): {resp.text}")
        return resp.parse() or {}

    def sign_in(self, email: str, password: str) -> UserToken:
        """Authenticates with email and password."""
        resp = self._services.apis.user.auth_password_signin(
            req={
                "payload": {
                    "email": email,
                    "password": password,
                    "app": self._services.config().app,
                }
            }
        )
        if not resp.ok:
            raise I6AuthError(f"Sign-in failed ({resp.status}): {resp.text}")
        data = resp.parse()
        token: UserToken = {
            "user_access_token": data.get("user_access_token", ""),
            "user_refresh_token": data.get("user_refresh_token", ""),
            "user_id": data.get("user_id", ""),
            "expires_at": int(time.time() * 1000) + int(data.get("expires_in", 3600) * 1000),
        }
        self._services.tokens().set_user_token(token)
        return token

    def sign_up(self, email: str, password: str) -> UserToken:
        """Registers a new user account with email and password."""
        resp = self._services.apis.user.auth_password_signup(
            req={
                "payload": {
                    "email": email,
                    "password": password,
                    "app": self._services.config().app,
                }
            }
        )
        if not resp.ok:
            raise I6AuthError(f"Sign-up failed ({resp.status}): {resp.text}")
        data = resp.parse()
        token: UserToken = {
            "user_access_token": data.get("user_access_token", ""),
            "user_refresh_token": data.get("user_refresh_token", ""),
            "user_id": data.get("user_id", ""),
            "expires_at": int(time.time() * 1000) + int(data.get("expires_in", 3600) * 1000),
        }
        self._services.tokens().set_user_token(token)
        return token

    def sign_out(self) -> None:
        """Signs out the user and clears stored credentials."""
        try:
            self._services.apis.user.auth_logout()
        except Exception:
            pass
        self._services.tokens().remove_user_token()

    def refresh(self) -> Optional[UserToken]:
        """Refreshes the user access token using the stored refresh token."""
        ut = self._services.tokens().get_user_token()
        if not ut or not (refresh_token := ut.get("user_refresh_token")):
            return None

        resp = self._services.apis.user.auth_refresh(
            req={
                "payload": {
                    "refresh_token": refresh_token,
                    "user_refresh_token": refresh_token,
                }
            },
            opts={
                "labels": {"token_types": "none"},
            },
        )
        if not resp.ok:
            self._services.tokens().remove_user_token()
            raise I6AuthError(f"Token refresh failed ({resp.status}): {resp.text}")

        data = resp.parse() or {}
        expires_at_val = data.get("expires_at")
        if expires_at_val is not None:
            expires_at = int(expires_at_val)
            if 0 < expires_at < 10_000_000_000:
                expires_at *= 1000
        else:
            expires_at = int(time.time() * 1000) + int(data.get("expires_in", 3600) * 1000)

        rf_expires_at_val = data.get("refresh_token_expires_at")
        if rf_expires_at_val is not None:
            rf_expires_at: Optional[int] = int(rf_expires_at_val)
            if rf_expires_at and 0 < rf_expires_at < 10_000_000_000:
                rf_expires_at *= 1000
        else:
            rf_expires_at = ut.get("refresh_token_expires_at")

        refreshed: UserToken = {
            "user_access_token": data.get("user_access_token", ut.get("user_access_token", "")),
            "user_refresh_token": data.get("user_refresh_token", refresh_token),
            "user_id": data.get("user_id", ut.get("user_id", "")),
            "expires_at": expires_at,
            "refresh_token_expires_at": rf_expires_at,
        }
        self._services.tokens().set_user_token(refreshed)
        return refreshed

    def device_code_start(self, client_id: Optional[str] = None) -> DeviceCodeFlow:
        """Initiates an OAuth device authorization flow."""
        app_name = client_id or self._services.config().app
        resp = self._services.apis.user.auth_device_code_create(
            req={
                "payload": {
                    "app": app_name,
                    "client_id": app_name,
                }
            }
        )
        if not resp.ok:
            raise I6AuthError(f"Device code initiation failed ({resp.status}): {resp.text}")
        return resp.parse() or {}

    def device_code_poll(
        self,
        device_code: str,
        interval: float = 5.0,
        timeout: float = 300.0,
    ) -> UserToken:
        """Polls for completion of the device authorization flow."""
        start_time = time.time()
        while time.time() - start_time < timeout:
            resp = self._services.apis.user.auth_device_token_create(
                req={
                    "payload": {
                        "device_code": device_code,
                    }
                }
            )
            if resp.ok:
                data = resp.parse() or {}
                status = data.get("status")
                if status == "pending":
                    time.sleep(interval)
                    continue
                if status == "denied":
                    raise I6AuthError("Device authorization was denied by user.")
                if status == "expired":
                    raise I6AuthError("Device authorization code expired.")

                token: UserToken = {
                    "user_access_token": data.get("user_access_token", ""),
                    "user_refresh_token": data.get("user_refresh_token", ""),
                    "user_id": data.get("user_id", ""),
                    "expires_at": int(data.get("expires_at") or (time.time() * 1000 + int(data.get("expires_in", 3600) * 1000))),
                }
                self._services.tokens().set_user_token(token)
                return token

            # Check if pending or actual error
            err_code = (resp.error or {}).get("code", "")
            if err_code not in ("authorization_pending", "bad_request"):
                raise I6AuthError(f"Device token polling failed: {resp.text}")

            time.sleep(interval)

        raise I6AuthError(f"Device authorization flow timed out after {timeout} seconds.")
