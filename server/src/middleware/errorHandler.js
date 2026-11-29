import { config } from '../config/env.js';

// Express 5 forwards errors from async route handlers here automatically.
// Throw an error with a `status` property to control the response code.
export function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose schema validation failed (e.g. name too short) -> show the first reason
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)[0]?.message || 'Invalid data';
  }

  // Unique index violated (e.g. email already registered)
  if (err.code === 11000) {
    status = 409;
    if (err.keyValue?.email) message = 'This email is already registered';
    else if (err.keyValue?.name) message = 'This name is already taken';
    else message = 'This value already exists';
  }

  // Invalid MongoDB id in the URL
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id';
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    error: message,
    ...(config.nodeEnv === 'development' && status >= 500 && { stack: err.stack }),
  });
}
