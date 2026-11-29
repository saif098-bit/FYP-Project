import math
import threading
import time
from collections import defaultdict, deque


class SlidingWindowLimiter:
    """In-memory limiter. Fine for a single process (FYP / dev); use Redis for multi-process deployments."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def retry_after(self, key: str, limit: int, window_seconds: int) -> int:
        """Seconds to wait before another hit is allowed (0 = allowed)."""
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] >= window_seconds:
                q.popleft()
            if len(q) >= limit:
                return max(1, math.ceil(window_seconds - (now - q[0])))
            return 0

    def record(self, key: str) -> None:
        with self._lock:
            self._hits[key].append(time.monotonic())

    def clear(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)


limiter = SlidingWindowLimiter()
