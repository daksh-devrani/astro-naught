import hashlib
import hmac
import os
import time
from urllib.parse import urlparse

from fastapi import HTTPException, Request, status

APP_SECRET_KEY = os.getenv("APP_SECRET_KEY", "astro-naught-dev-secret-key-change-in-prod")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

ALLOWED_WEB_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "https://astro-naught.vercel.app",
]


def _get_allowed_web_origins() -> list[str]:
    origins = list(ALLOWED_WEB_ORIGINS)
    frontend_url = os.getenv("FRONTEND_URL")
    if frontend_url:
        origins.append(frontend_url.strip())
    extra = os.getenv("ALLOWED_WEB_ORIGINS", "")
    if extra:
        origins.extend(item.strip() for item in extra.split(",") if item.strip())
    return origins


def _is_trusted_web_origin(origin_or_referer: str, allowed_origins: list[str]) -> bool:
    if not origin_or_referer:
        return False
    parsed = urlparse(origin_or_referer.strip())
    if not parsed.scheme or not parsed.netloc:
        return False
    candidate = f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"
    for allowed in allowed_origins:
        a_parsed = urlparse(allowed.strip())
        if a_parsed.scheme and a_parsed.netloc:
            if candidate == f"{a_parsed.scheme.lower()}://{a_parsed.netloc.lower()}":
                return True
    return False


def _verify_hmac_headers(
    timestamp_str: str | None,
    signature: str | None,
    path: str,
    secret_key: str,
) -> bool:
    if not timestamp_str or not signature:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing security headers (X-App-Timestamp or X-App-Signature).",
        )

    # 1. Replay attack defense: verify timestamp is within +/- 60 seconds
    try:
        req_timestamp = int(timestamp_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid timestamp format.",
        )

    now = int(time.time())
    if abs(now - req_timestamp) > 60:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Request timestamp expired. Clock skew exceeded 60 seconds.",
        )

    # 2. Compute expected HMAC: "<timestamp>:<path>"
    msg = f"{timestamp_str}:{path}".encode("utf-8")
    expected_signature = hmac.new(
        secret_key.encode("utf-8"),
        msg,
        hashlib.sha256,
    ).hexdigest()

    # 3. Constant-time comparison to prevent timing attacks
    if not hmac.compare_digest(signature, expected_signature):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid request signature.",
        )

    return True


async def verify_mobile_hmac(request: Request):
    """
    Dual-path authentication dependency:
    - Enforces strict HMAC-SHA256 + +/-60s replay protection whenever mobile/signed
      headers (`X-App-Timestamp`/`X-Web-Timestamp` or `X-App-Signature`) are present.
    - Allows bypass in development mode unless `APP_ENFORCE_AUTH=true`.
    - In production / enforced mode without signed headers, allows explicit trusted web
      origin requests (`X-Client-Platform: web` with `Origin` or `Referer` matching
      `ALLOWED_WEB_ORIGINS` / `FRONTEND_URL`), and rejects all other requests with 401.
    """
    timestamp_str = (
        request.headers.get("X-App-Timestamp")
        or request.headers.get("X-Web-Timestamp")
    )
    signature = request.headers.get("X-App-Signature")
    secret_key = os.getenv("APP_SECRET_KEY", APP_SECRET_KEY)

    if timestamp_str is not None or signature is not None:
        return _verify_hmac_headers(timestamp_str, signature, request.url.path, secret_key)

    env = os.getenv("ENVIRONMENT", ENVIRONMENT).strip().lower()
    enforce_auth = os.getenv("APP_ENFORCE_AUTH", "false").strip().lower() == "true"
    if env == "development" and not enforce_auth:
        return True

    client_platform = (request.headers.get("X-Client-Platform") or "").strip().lower()
    origin_or_referer = request.headers.get("Origin") or request.headers.get("Referer") or ""
    if client_platform == "web" and _is_trusted_web_origin(
        origin_or_referer, _get_allowed_web_origins()
    ):
        return True

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Missing security headers (X-App-Timestamp or X-App-Signature).",
    )
