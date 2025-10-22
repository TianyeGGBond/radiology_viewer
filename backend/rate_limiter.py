"""
Rate limiting and concurrency control for the Radiology Image Viewer
"""
import asyncio
import time
from typing import Dict, Optional
from collections import defaultdict, deque
import logging

logger = logging.getLogger(__name__)

class RateLimiter:
    """Token bucket rate limiter implementation"""
    
    def __init__(self, capacity: int, refill_rate: float):
        self.capacity = capacity
        self.refill_rate = refill_rate
        self.tokens = capacity
        self.last_refill = time.time()
        self._lock = asyncio.Lock()
    
    async def acquire(self, tokens: int = 1) -> bool:
        """Acquire tokens from the bucket"""
        async with self._lock:
            now = time.time()
            # Refill tokens based on time elapsed
            time_passed = now - self.last_refill
            self.tokens = min(self.capacity, self.tokens + time_passed * self.refill_rate)
            self.last_refill = now
            
            if self.tokens >= tokens:
                self.tokens -= tokens
                return True
            return False

class ConcurrencyLimiter:
    """Concurrency control using asyncio.Semaphore"""
    
    def __init__(self, max_concurrent: int):
        self.semaphore = asyncio.Semaphore(max_concurrent)
        self.active_tasks: Dict[str, int] = defaultdict(int)
        self._lock = asyncio.Lock()
    
    async def acquire(self, user_id: str) -> bool:
        """Acquire a semaphore for the user"""
        async with self._lock:
            if self.active_tasks[user_id] >= 3:  # Max 3 concurrent tasks per user
                return False
            
            self.active_tasks[user_id] += 1
            await self.semaphore.acquire()
            return True
    
    async def release(self, user_id: str):
        """Release a semaphore for the user"""
        async with self._lock:
            self.active_tasks[user_id] = max(0, self.active_tasks[user_id] - 1)
            self.semaphore.release()

# Global rate limiters
rate_limiter = RateLimiter(capacity=100, refill_rate=10)  # 100 requests, refill 10 per second
concurrency_limiter = ConcurrencyLimiter(max_concurrent=20)  # Max 20 concurrent tasks globally

async def check_rate_limit(user_id: str) -> bool:
    """Check if user is within rate limits"""
    # Check global rate limit
    if not await rate_limiter.acquire():
        logger.warning(f"Rate limit exceeded for user {user_id}")
        return False
    
    # Check concurrency limit
    if not await concurrency_limiter.acquire(user_id):
        logger.warning(f"Concurrency limit exceeded for user {user_id}")
        return False
    
    return True

async def release_rate_limit(user_id: str):
    """Release rate limit resources for user"""
    await concurrency_limiter.release(user_id)
