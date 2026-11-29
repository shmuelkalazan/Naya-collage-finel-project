import User from '../models/User.js';
import { TOKEN_COOKIE, verifyToken } from '../utils/token.js';

function unauthorized(message) {
  const err = new Error(message);
  err.status = 401;
  return err;
}

// Protects a route: requires the login cookie set by /api/auth/login or /register.
// On success the logged-in user is available as req.user.
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[TOKEN_COOKIE];
  if (!token) {
    throw unauthorized('Please log in to continue');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw unauthorized('Your session has expired, please log in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw unauthorized('User no longer exists');
  }

  req.user = user;
  next();
}
