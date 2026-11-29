import { rateLimit, MemoryStore } from 'express-rate-limit';

const MINUTE = 60 * 1000;

// The counters of every limiter, kept in memory (they start from zero when the server restarts)
const stores = [];

// Limits how many requests one IP address can send in a time window,
// so passwords can't be guessed by brute force and public forms can't be spammed.
// Over the limit the client gets 429 with the same { error } shape as every other error.
function limiter({ name, windowMinutes, limit, message, skipSuccessfulRequests = false }) {
  const store = new MemoryStore();
  stores.push(store);

  return rateLimit({
    store,
    windowMs: windowMinutes * MINUTE,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8', // tells the client when it can try again (RateLimit header)
    legacyHeaders: false,
    message: { error: message },
    // Someone hitting a limit may be guessing passwords or spamming - worth a log line
    handler(req, res, next, options) {
      req.log?.warn({ limiter: name, ip: req.ip }, 'Rate limit reached');
      res.status(options.statusCode).json(options.message);
    },
  });
}

// Only failed logins count, so a user who logs in correctly is never blocked
export const loginLimiter = limiter({
  name: 'login',
  windowMinutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please try again in 15 minutes.',
});

export const registerLimiter = limiter({
  name: 'register',
  windowMinutes: 60,
  limit: 10,
  message: 'Too many registrations from this network. Please try again later.',
});

export const contactLimiter = limiter({
  name: 'contact',
  windowMinutes: 15,
  limit: 5,
  message: 'Too many messages. Please try again in a few minutes.',
});

// Start every limiter from zero. Used by the tests, where every request comes from
// the same IP, so one test's failed logins can't block the next test.
export function resetRateLimits() {
  for (const store of stores) store.resetAll();
}
