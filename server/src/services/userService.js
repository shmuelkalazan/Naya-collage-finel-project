// Students and lecturers, managed by the admin.
// Admins themselves can't be managed here (they are created with the create-admin script).
import User, { MANAGED_ROLES, STATUSES } from '../models/User.js';
import { httpError } from '../utils/httpError.js';

async function findManagedUser(id) {
  const user = await User.findById(id);
  if (!user || !MANAGED_ROLES.includes(user.role)) {
    throw httpError('User not found', 404);
  }
  return user;
}

// Move a user from one status to another, e.g. active -> inactive.
// Fails if the user isn't in the expected status (e.g. deactivating twice).
async function changeStatus(id, from, to, wrongStatusMessage) {
  const user = await findManagedUser(id);
  if (user.status !== from) throw httpError(wrongStatusMessage);
  user.status = to;
  await user.save();
  return user;
}

// Both filters are optional: { role: 'student' | 'lecturer', status: 'pending' | 'active' | 'inactive' }
export function listUsers({ role, status } = {}) {
  const filter = { role: { $in: MANAGED_ROLES } };

  if (role) {
    if (!MANAGED_ROLES.includes(role)) throw httpError('Invalid role');
    filter.role = role;
  }
  if (status) {
    if (!STATUSES.includes(status)) throw httpError('Invalid status');
    filter.status = status;
  }

  return User.find(filter).sort({ name: 1 });
}

// Users added by the admin are active right away
export function createUser({ name, email, password, role }) {
  if (!MANAGED_ROLES.includes(role)) {
    throw httpError('Role must be student or lecturer');
  }
  return User.create({ name, email, password, role, status: 'active' });
}

// An empty password keeps the current one
export async function updateUser(id, { name, email, password }) {
  const user = await findManagedUser(id);

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (password) user.password = password; // hashed by the User model (and ends their sessions)

  await user.save();
  return user;
}

// Approve a pending registration. The admin decides here whether it is a student or a lecturer.
export async function approveUser(id, role) {
  if (!MANAGED_ROLES.includes(role)) {
    throw httpError('Choose a role: student or lecturer');
  }

  const user = await findManagedUser(id);
  if (user.status !== 'pending') {
    throw httpError('This user is already approved');
  }

  user.role = role;
  user.status = 'active';
  await user.save();
  return user;
}

// Instead of deleting: the user can't log in and disappears from class lists,
// but their classes, grades and attendance are kept
export function deactivateUser(id) {
  return changeStatus(id, 'active', 'inactive', 'Only active users can be deactivated');
}

// Undo a deactivate - everything comes back
export function reactivateUser(id) {
  return changeStatus(id, 'inactive', 'active', 'This user is not deactivated');
}

// Only pending registrations are ever deleted. Approved users are deactivated instead,
// so their grades and attendance are never lost. (A pending user can't be in a class
// yet, so there is nothing else to clean up.)
export async function rejectRegistration(id) {
  const user = await findManagedUser(id);
  if (user.status !== 'pending') {
    throw httpError('Approved users can not be deleted. Deactivate them instead.');
  }
  await user.deleteOne();
  return user;
}
