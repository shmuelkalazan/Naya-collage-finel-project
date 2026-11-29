// HTTP layer for /api/auth: reads the request, calls authService, sends the answer.
// The login cookie is set here (it is part of HTTP); the rules are in the service.
import * as authService from '../services/authService.js';
import { signToken, setTokenCookie, clearTokenCookie } from '../utils/token.js';

// Log the user in: the token goes into an httpOnly cookie, not the response body.
function sendSession(res, user) {
  setTokenCookie(res, signToken(user.id));
  res.json({ user });
}

// POST /api/auth/register  { name, email, password }
export async function register(req, res) {
  const user = await authService.register(req.body || {});
  req.log.info({ event: 'auth.registered', newUserId: String(user._id) }, 'New registration');
  res.status(201).json({
    message: 'Registration received! You can log in after an admin approves your account.',
  });
}

// POST /api/auth/login  { email, password }
export async function login(req, res) {
  let user;
  try {
    user = await authService.login(req.body || {});
  } catch (err) {
    // Many failures for one email = someone may be guessing its password
    const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : undefined;
    req.log.warn({ event: 'auth.login_failed', email, reason: err.message }, 'Login failed');
    throw err;
  }

  req.log.info({ event: 'auth.login', userId: String(user._id), role: user.role }, 'Logged in');
  sendSession(res, user);
}

// POST /api/auth/logout - removes the login cookie
export function logout(req, res) {
  clearTokenCookie(res);
  res.json({ message: 'Logged out' });
}

// GET /api/auth/me  (requires login) - returns the current user
export function me(req, res) {
  res.json({ user: req.user });
}

// PATCH /api/auth/me  { name }  (requires login) - edit my own profile
export async function updateMe(req, res) {
  const user = await authService.updateProfile(req.user, { name: req.body?.name });
  res.json({ user });
}

// POST /api/auth/change-password  { currentPassword, newPassword }  (requires login)
// Logs out every other device; this one gets a fresh cookie so it stays logged in.
export async function changePassword(req, res) {
  const user = await authService.changePassword(req.user._id, req.body || {});
  req.log.info({ event: 'auth.password_changed' }, 'Password changed');
  sendSession(res, user);
}
