import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request

_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(name: str, max_calls: int, window_seconds: int):
    """Simple in-memory per-IP rate limiter for a single endpoint."""

    def dependency(request: Request):
        ip = request.client.host if request.client else "unknown"
        key = f"{name}:{ip}"
        now = time.time()
        q = _hits[key]
        while q and now - q[0] > window_seconds:
            q.popleft()
        if len(q) >= max_calls:
            raise HTTPException(status_code=429, detail="Too many requests. Please wait a moment and try again.")
        q.append(now)

    return dependency
