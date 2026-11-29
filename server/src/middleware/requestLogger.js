import { randomUUID } from 'node:crypto';
import pinoHttp from 'pino-http';
import { logger as appLogger } from '../utils/logger.js';

// A request id sent by a proxy in front of us is reused (so its logs and ours match),
// but only if it looks like an id - anything else gets a fresh one
const REQUEST_ID = /^[\w-]{1,64}$/;

// Requests that would only add noise: health checks and the client's static files
function isNoise(req) {
  return req.url === '/api/health' || req.url.startsWith('/assets/');
}

// Logs one line per request when it finishes:
//   INFO  GET /api/lecturer/classes 200 12ms   { reqId, userId, role }
// 4xx answers are logged as warnings, 5xx as errors (with the stack trace).
// It also gives every request `req.log`: a logger that adds this request's id to each line.
export function requestLogger(logger = appLogger) {
  return pinoHttp({
    logger,
    // Lines written with req.log carry only `reqId` (not the whole request),
    // which is enough to match them with the request's own line
    quietReqLogger: true,

    genReqId(req, res) {
      const incoming = req.headers['x-request-id'];
      const id = typeof incoming === 'string' && REQUEST_ID.test(incoming) ? incoming : randomUUID();
      res.setHeader('X-Request-Id', id); // shown to the client, so a bug report can include it
      return id;
    },

    // Called again when the response is finished - by then requireAuth has set req.user,
    // so the request's line says who made it
    customProps: (req) => (req.user ? { userId: String(req.user._id), role: req.user.role } : {}),

    customLogLevel(req, res, err) {
      if (err || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },

    customSuccessMessage: (req, res, ms) => `${req.method} ${req.originalUrl} ${res.statusCode} ${Math.round(ms)}ms`,
    customErrorMessage: (req, res, err) => `${req.method} ${req.originalUrl} ${res.statusCode} ${err.message}`,

    // Only what is needed to find a request - no headers (cookies!) and no bodies (passwords!)
    serializers: {
      req: (req) => ({ method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },

    autoLogging: { ignore: isNoise },
  });
}
