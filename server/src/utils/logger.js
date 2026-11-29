import pino from 'pino';
import { config } from '../config/env.js';

// Anything that could let someone log in as a user must never reach the logs.
// (The request logger doesn't log headers or bodies at all - this is a second safety net.)
export const REDACT_PATHS = [
  'req.headers.cookie',
  'req.headers.authorization',
  'res.headers["set-cookie"]',
  'password',
  '*.password',
  '*.currentPassword',
  '*.newPassword',
  'token',
  '*.token',
];

// The app's logger. Use it instead of console.log:
//   logger.info({ classId }, 'Class archived')   - fields first, then the message
//   logger.error({ err }, 'Something failed')    - `err` gets its stack trace printed
// Inside a request use req.log instead: it adds the request id and the logged-in user.
//
// development: colored, readable lines (pino-pretty)
// production:  one JSON object per line, which hosting log viewers can search and filter
// `destination` lets the tests capture the output.
export function createLogger({ level = config.logLevel, pretty = config.nodeEnv === 'development' } = {}, destination) {
  return pino(
    {
      level,
      redact: { paths: REDACT_PATHS, censor: '[hidden]' },
      ...(pretty &&
        !destination && {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'HH:MM:ss',
              singleLine: true,
              // Already in the message ("GET /api/... 200 12ms") or only useful to machines
              ignore: 'pid,hostname,req,res,responseTime,reqId',
            },
          },
        }),
    },
    destination
  );
}

export const logger = createLogger();
