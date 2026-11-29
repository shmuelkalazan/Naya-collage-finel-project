import User from '../models/User.js';
import { signToken, setTokenCookie, clearTokenCookie } from '../utils/token.js';

function httpError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Log the user in: the token goes into an httpOnly cookie, not the response body.
function sendSession(res, user, status = 200) {
  setTokenCookie(res, signToken(user.id));
  res.status(status).json({ user });
}

// POST /api/auth/register  { name, email, password }
export async function register(req, res) {
  const { name, email, password } = req.body || {};

  // Only pick the allowed fields - never let the client set "role".
  const user = await User.create({ name, email, password });
  sendSession(res, user, 201);
}

// POST /api/auth/login  { email, password }
export async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    throw httpError('Email and password are required');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  // Same message for "no such user" and "wrong password", so attackers
  // can't find out which emails are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw httpError('Invalid email or password', 401);
  }

  sendSession(res, user);
}

// POST /api/auth/logout - removes the login cookie
export function logout(req, res) {
  clearTokenCookie(res);
  res.json({ message: 'Logged out' });
}

// GET /api/auth/me  (requires login) - returns the current user
export async function me(req, res) {
  res.json({ user: req.user });
}
