import { sendError } from '../utils/apiResponse.js';

/**
 * Standard HTTP Security Headers (OWASP recommendations)
 */
export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};

/**
 * In-memory sliding window rate limiter
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxRequests = 100,
  message = 'Too many requests from this IP, please try again later.'
} = {}) => {
  const ipHits = new Map();

  return (req, res, next) => {
    // In test environment, allow bypassing if flagged or set higher
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-ratelimit']) {
      return next();
    }

    const ip = req.ip || req.connection?.remoteAddress || 'unknown-ip';
    const now = Date.now();

    const record = ipHits.get(ip) || [];
    // Filter timestamps within window
    const recentHits = record.filter((timestamp) => now - timestamp < windowMs);

    if (recentHits.length >= maxRequests) {
      const retryAfterSeconds = Math.ceil((recentHits[0] + windowMs - now) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);
      return sendError(res, message, 429);
    }

    recentHits.push(now);
    ipHits.set(ip, recentHits);

    // Periodically prune stale entries
    if (ipHits.size > 5000) {
      for (const [key, timestamps] of ipHits.entries()) {
        if (timestamps.every((t) => now - t > windowMs)) {
          ipHits.delete(key);
        }
      }
    }

    next();
  };
};

export default {
  securityHeaders,
  createRateLimiter
};
