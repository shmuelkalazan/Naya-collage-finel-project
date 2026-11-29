import User, { BLOCKED_STATUS_MESSAGES } from '../models/User.js';
import { signToken, setTokenCookie, clearTokenCookie } from '../utils/token.js';
import { httpError } from '../utils/httpError.js';

// Log the user in: the token goes into an httpOnly cookie, not the response body.
function sendSession(res, user, status = 200) {
  setTokenCookie(res, signToken(user.id));
  res.status(status).json({ user });
}

// POST /api/auth/register  { name, email, password }
// Creates a pending user. When approving, the admin decides if they are a
// student or a lecturer. They can log in only after that approval.
export async function register(req, res) {
  const { name, email, password } = req.body || {};

  // Only pick the allowed fields - never let the client set "role" or "status".
  await User.create({ name, email, password });
  res.status(201).json({
    message: 'Registration received! You can log in after an admin approves your account.',
  });
}

// POST /api/auth/login  { email, password }
export async function login(req, res) {
  const { email, password } = req.body || {};
  // Must be non-empty strings (a number or object would crash bcrypt with a 500)
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw httpError('Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  // Same message for "no such user" and "wrong password", so attackers
  // can't find out which emails are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw httpError('Invalid email or password', 401);
  }

  if (user.status !== 'active') {
    throw httpError(BLOCKED_STATUS_MESSAGES[user.status], 403);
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

// PATCH /api/auth/me  { name }  (requires login) - edit my own profile.
// Only the name: the email is what the user logs in with, so only an admin changes it.
export async function updateMe(req, res) {
  const { name } = req.body || {};
  if (name === undefined) throw httpError('Nothing to update');

  req.user.name = name; // validated by the User model (2-50 characters)
  await req.user.save();
  res.json({ user: req.user });
}

// POST /api/auth/change-password  { currentPassword, newPassword }  (requires login)
// Logs out every other device; this one gets a fresh cookie so it stays logged in.
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    throw httpError('Current and new password are required');
  }

  const user = await User.findById(req.user._id).select('+password');
  // 400, not 401: the user is logged in, they only typed the wrong password
  if (!(await user.comparePassword(currentPassword))) {
    throw httpError('Your current password is incorrect');
  }
  if (newPassword === currentPassword) {
    throw httpError('The new password must be different from the current one');
  }

  user.password = newPassword; // validated and hashed by the User model
  await user.save();
  sendSession(res, user);
}
