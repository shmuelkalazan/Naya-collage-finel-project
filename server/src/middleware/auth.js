import User, { BLOCKED_STATUS_MESSAGES } from '../models/User.js';
import { TOKEN_COOKIE, verifyToken } from '../utils/token.js';
import { httpError } from '../utils/httpError.js';

// Protects a route: requires the login cookie set by /api/auth/login.
// On success the logged-in user is available as req.user.
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[TOKEN_COOKIE];
  if (!token) {
    throw httpError('Please log in to continue', 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw httpError('Your session has expired, please log in again', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw httpError('User no longer exists', 401);
  }
  if (user.tokenIssuedBeforePasswordChange(payload.iat)) {
    throw httpError('Your password was changed. Please log in again.', 401);
  }
  // Checked on every request, so deactivating a user logs them out right away
  if (user.status !== 'active') {
    throw httpError(BLOCKED_STATUS_MESSAGES[user.status], 403);
  }

  req.user = user;
  // From here on, every req.log line of this request says who made it
  // (the request's own line gets it from requestLogger's customProps)
  req.log?.setBindings({ userId: String(user._id), role: user.role });
  next();
}

// Use after requireAuth: only lets in users with one of the given roles.
// Example: router.use(requireAuth, requireRole('admin'))
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      throw httpError('You do not have permission to do this', 403);
    }
    next();
  };
}
