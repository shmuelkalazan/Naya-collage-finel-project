import { httpError } from '../utils/httpError.js';

// Our bodies are at most 3 levels deep ({ records: [{ student, status }] })
const MAX_DEPTH = 10;

// Does a JSON body contain a key like "$ne" or "$gt", at any depth?
// Too deeply nested counts as yes, so a huge nested body can't overflow the stack.
function hasOperatorKey(value, depth = 0) {
  if (value === null || typeof value !== 'object') return false;
  if (depth > MAX_DEPTH) return true;
  if (Array.isArray(value)) return value.some((item) => hasOperatorKey(item, depth + 1));
  return Object.entries(value).some(
    ([key, item]) => key.startsWith('$') || hasOperatorKey(item, depth + 1)
  );
}

// Second safety net against NoSQL injection. Body values sometimes end up inside a
// database filter (e.g. { _id: req.body.studentId }), and a value like { "$ne": null }
// would turn "this user" into "any user". The services already expect plain strings,
// but no real request from our client ever has a "$" key, so reject them all here.
// (URL params and the query string are always plain strings in Express 5.)
export function rejectOperators(req, res, next) {
  if (hasOperatorKey(req.body)) throw httpError('Invalid request body');
  next();
}
