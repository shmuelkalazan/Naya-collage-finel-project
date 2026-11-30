// Create an error with an HTTP status code.
// Throw it from any route - errorHandler sends it to the client as { error: message }.
export function httpError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}
