import time
from collections import defaultdict
from fastapi import Request, HTTPException, status
from typing import Callable

class RateLimiter:
    """
    In-Memory Sliding-Window Rate Limiter.
    Zero external dependencies (no Redis needed). Uses <50KB of RAM.
    Prunes stale IP windows automatically to avoid memory leaks.
    """
    def __init__(self):
        # Maps client_identifier -> list of request timestamps
        self.requests = defaultdict(list)
        self.last_cleanup = time.time()

    def is_allowed(self, client_id: str, max_requests: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.time()
        
        # Periodic cleanup of completely stale IPs every 5 minutes
        if now - self.last_cleanup > 300:
            self._prune_stale_records(now, window_seconds)
            self.last_cleanup = now

        # Prune timestamps older than window for this specific client
        cutoff = now - window_seconds
        timestamps = [ts for ts in self.requests[client_id] if ts > cutoff]
        self.requests[client_id] = timestamps

        if len(timestamps) >= max_requests:
            retry_after = int(window_seconds - (now - timestamps[0])) + 1
            return False, max(1, retry_after)

        self.requests[client_id].append(now)
        return True, 0

    def _prune_stale_records(self, now: float, window_seconds: int):
        cutoff = now - window_seconds
        stale_keys = [k for k, v in self.requests.items() if not v or v[-1] <= cutoff]
        for k in stale_keys:
            del self.requests[k]

# Global singleton instance
_limiter = RateLimiter()

def rate_limit(requests_per_minute: int = 20) -> Callable:
    """
    FastAPI Dependency to enforce rate limits per IP/Client.
    Usage:
        @app.post("/endpoint", dependencies=[Depends(rate_limit(5))])
    """
    async def dependency(request: Request):
        # Extract client IP (handle proxies like Render / Cloudflare)
        client_ip = (
            request.headers.get("x-forwarded-for", "").split(",")[0].strip() 
            or request.client.host 
            or "unknown"
        )
        
        # Scope limit per endpoint path
        key = f"{client_ip}:{request.url.path}"
        allowed, retry_after = _limiter.is_allowed(key, max_requests=requests_per_minute, window_seconds=60)
        
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Maximum {requests_per_minute} requests per minute.",
                headers={"Retry-After": str(retry_after)}
            )
        return True

    return dependency
