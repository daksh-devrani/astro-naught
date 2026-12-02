from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

class ContentLengthLimitMiddleware(BaseHTTPMiddleware):
    """
    Perimeter DoS Shield:
    Rejects any request body exceeding max_content_length (default 64 KB).
    Protects Render's 512MB RAM from memory-exhaustion attacks.
    """
    def __init__(self, app, max_content_length: int = 65536):
        super().__init__(app)
        self.max_content_length = max_content_length

    async def dispatch(self, request: Request, call_next):
        # 1. Check Content-Length header if present
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > self.max_content_length:
                    return JSONResponse(
                        status_code=413,
                        content={
                            "error": "Payload Too Large",
                            "detail": f"Request body exceeds maximum allowed size of {self.max_content_length} bytes."
                        }
                    )
            except ValueError:
                return JSONResponse(
                    status_code=400,
                    content={"error": "Bad Request", "detail": "Invalid Content-Length header."}
                )

        # 2. Check stream reading for chunked uploads without Content-Length header
        if request.method in ("POST", "PUT", "PATCH"):
            body_bytes = await request.body()
            if len(body_bytes) > self.max_content_length:
                return JSONResponse(
                    status_code=413,
                    content={
                        "error": "Payload Too Large",
                        "detail": f"Request body stream exceeds maximum allowed size of {self.max_content_length} bytes."
                    }
                )

        response = await call_next(request)
        return response
