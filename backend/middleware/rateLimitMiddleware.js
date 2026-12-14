import ApiError from '../utils/ApiError.js';

/**
 * Simple in-memory sliding-window rate limiter for API endpoints.
 * Prevents brute-force authentication attempts and protects AI API quota.
 */
export function createRateLimiter({
  windowMs = 60_000,
  maxRequests = 20,
  message = 'AI rate limit exceeded.',
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.user?._id ? String(req.user._id) : req.ip || 'anonymous';
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (hits.get(key) || []).filter((ts) => ts > windowStart);
    if (timestamps.length >= maxRequests) {
      const retryAfterSec = Math.ceil((timestamps[0] + windowMs - now) / 1000);
      res.set('Retry-After', String(Math.max(1, retryAfterSec)));
      return next(
        new ApiError(429, `${message} Please try again in ${Math.max(1, retryAfterSec)}s.`)
      );
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    next();
  };
}
