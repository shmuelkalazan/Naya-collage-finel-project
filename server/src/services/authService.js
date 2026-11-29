import User, { BLOCKED_STATUS_MESSAGES } from '../models/User.js';
import { httpError } from '../utils/httpError.js';

function isFilledString(value) {
  return typeof value === 'string' && value !== '';
}

// Creates a pending account. When approving, the admin decides if it is a student or a
// lecturer. Only these three fields are used - nobody can set their own role or status.
export function register({ name, email, password }) {
  return User.create({ name, email, password });
}

// Returns the user when the email and password are right and the account is active.
export async function login({ email, password }) {
  // Must be non-empty strings (a number or object would crash bcrypt with a 500)
  if (!isFilledString(email) || !isFilledString(password)) {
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
  return user;
}

// The user edits their own profile. Only the name: the email is what they log in with,
// so only an admin changes it.
export async function updateProfile(user, { name }) {
  if (name === undefined) throw httpError('Nothing to update');
  user.name = name; // validated by the User model (2-50 characters)
  await user.save();
  return user;
}

// Changing the password ends the user's other sessions (see User.passwordChangedAt).
export async function changePassword(userId, { currentPassword, newPassword }) {
  if (!isFilledString(currentPassword) || !isFilledString(newPassword)) {
    throw httpError('Current and new password are required');
  }

  const user = await User.findById(userId).select('+password');
  // 400, not 401: the user is logged in, they only typed the wrong password
  if (!(await user.comparePassword(currentPassword))) {
    throw httpError('Your current password is incorrect');
  }
  if (newPassword === currentPassword) {
    throw httpError('The new password must be different from the current one');
  }

  user.password = newPassword; // validated and hashed by the User model
  await user.save();
  return user;
}
