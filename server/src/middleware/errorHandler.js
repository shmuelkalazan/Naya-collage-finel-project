import { config } from '../config/env.js';

// Express 5 forwards errors from async route handlers here automatically.
// Throw an error with a `status` property to control the response code.
// Express only treats a middleware as an error handler when it takes 4 arguments,
// so `_next` must stay even though it isn't used.
export function errorHandler(err, req, res, _next) {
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

  // A file that doesn't exist (e.g. an old /assets/... link). Its message holds the
  // file's full path on the server, which visitors must not see.
  if (err.code === 'ENOENT') {
    status = 404;
    message = 'Not found';
  }

  if (status >= 500) {
    // The request logger prints this error, with its stack trace, in the request's log line...
    res.err = err;
    // ...but a real server's visitors only get a general message
    if (config.nodeEnv === 'production') message = 'Something went wrong. Please try again.';
  }

  res.status(status).json({
    error: message,
    ...(config.nodeEnv === 'development' && status >= 500 && { stack: err.stack }),
  });
}
