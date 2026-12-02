import sys
import os
import json
import time
import asyncio

# Ensure project root is in sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import generate_cryptographic_code
from backend.security.limiter import RateLimiter
from backend.security.middleware import ContentLengthLimitMiddleware
from backend.api.main import BirthData, OracleRequest
from pydantic import ValidationError

def test_cryptographic_ids():
    print("[1] Testing Cryptographic Report Tokens...")
    tokens = set()
    for _ in range(100):
        t = generate_cryptographic_code()
        assert len(t) >= 12, "Token too short"
        assert t not in tokens, "Collision detected"
        tokens.add(t)
    print(f" -> PASSED: Generated 100 unique, high-entropy tokens (sample: {list(tokens)[0]}).")

def test_pydantic_input_bounds():
    print("[2] Testing Strict Pydantic Validation Bounds...")
    # Test 1: Invalid latitude (> 90.0)
    try:
        BirthData(
            name="Tester", gender="Male", year=1998, month=6, day=14,
            utc_hour=12.0, utc_minute=0.0, latitude=999.0, longitude=77.0
        )
        assert False, "Failed to reject invalid latitude 999.0"
    except ValidationError:
        pass

    # Test 2: Invalid gender
    try:
        BirthData(
            name="Tester", gender="InvalidAlienGender", year=1998, month=6, day=14,
            utc_hour=12.0, utc_minute=0.0, latitude=28.0, longitude=77.0
        )
        assert False, "Failed to reject invalid gender"
    except ValidationError:
        pass

    # Test 3: Overly long question (> 500 chars)
    valid_person = BirthData(
        name="Tester", gender="Male", year=1998, month=6, day=14,
        utc_hour=12.0, utc_minute=0.0, latitude=28.0, longitude=77.0
    )
    try:
        OracleRequest(person=valid_person, question="W" * 501)
        assert False, "Failed to reject 501 character question"
    except ValidationError:
        pass

    # Test 4: Valid input passes
    valid_oracle = OracleRequest(person=valid_person, question="When will I get married?")
    assert valid_oracle.question == "When will I get married?"
    print(" -> PASSED: Boundary enforcement verified on coordinates, gender patterns, and question lengths.")

def test_rate_limiter_logic():
    print("[3] Testing In-Memory Sliding-Window Rate Limiter...")
    limiter = RateLimiter()
    client_id = "192.168.1.50:/api/v1/oracle"
    
    # Allow 5 requests
    for i in range(5):
        allowed, retry_after = limiter.is_allowed(client_id, max_requests=5, window_seconds=60)
        assert allowed is True, f"Request {i+1} should have been allowed"

    # 6th request must be rejected
    allowed, retry_after = limiter.is_allowed(client_id, max_requests=5, window_seconds=60)
    assert allowed is False, "6th request should have been rejected"
    assert retry_after > 0, "Retry-After should be greater than 0"
    print(f" -> PASSED: Rate limit threshold enforced. 6th call rejected with Retry-After={retry_after}s.")

async def test_asgi_body_size_middleware():
    print("[4] Testing Body Size Limiter ASGI Middleware (Zero External Dependencies)...")
    
    async def dummy_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = ContentLengthLimitMiddleware(dummy_app, max_content_length=65536)

    # 1. Test Content-Length > 64KB rejected with 413
    oversized_scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/v1/chart",
        "headers": [(b"content-length", b"70000")]
    }
    
    received_messages = []
    async def mock_receive():
        return {"type": "http.request", "body": b""}
    async def mock_send(message):
        received_messages.append(message)

    await middleware(oversized_scope, mock_receive, mock_send)
    assert received_messages[0]["status"] == 413, f"Expected 413, got {received_messages[0]['status']}"
    print(" -> PASSED: Oversized Content-Length correctly returned HTTP 413 Payload Too Large.")

if __name__ == "__main__":
    print("=== ASTRO-NAUGHT SECURITY VERIFICATION SUITE ===")
    test_cryptographic_ids()
    test_pydantic_input_bounds()
    test_rate_limiter_logic()
    asyncio.run(test_asgi_body_size_middleware())
    print("=== ALL 4 SECURITY MODULES VERIFIED & PASSING ===")
