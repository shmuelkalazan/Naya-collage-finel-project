import User, { MANAGED_ROLES, STATUSES } from '../models/User.js';
import { httpError } from '../utils/httpError.js';

// Find a student or lecturer by id. Admins can't be managed through these routes.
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

// GET /api/admin/users?role=student|lecturer&status=pending|active|inactive
export async function listUsers(req, res) {
  const { role, status } = req.query;
  const filter = { role: { $in: MANAGED_ROLES } };

  if (role) {
    if (!MANAGED_ROLES.includes(role)) throw httpError('Invalid role');
    filter.role = role;
  }
  if (status) {
    if (!STATUSES.includes(status)) throw httpError('Invalid status');
    filter.status = status;
  }

  const users = await User.find(filter).sort({ name: 1 });
  res.json({ users });
}

// POST /api/admin/users  { name, email, password, role }
// Users added by the admin are active right away.
export async function createUser(req, res) {
  const { name, email, password, role } = req.body || {};
  if (!MANAGED_ROLES.includes(role)) {
    throw httpError('Role must be student or lecturer');
  }

  const user = await User.create({ name, email, password, role, status: 'active' });
  res.status(201).json({ user });
}

// PATCH /api/admin/users/:id  { name?, email?, password? }
export async function updateUser(req, res) {
  const user = await findManagedUser(req.params.id);
  const { name, email, password } = req.body || {};

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (password) user.password = password; // hashed by the pre-save hook

  await user.save();
  res.json({ user });
}

// PATCH /api/admin/users/:id/approve  { role } - approve a pending registration.
// The admin decides here whether the new user is a student or a lecturer.
export async function approveUser(req, res) {
  const { role } = req.body || {};
  if (!MANAGED_ROLES.includes(role)) {
    throw httpError('Choose a role: student or lecturer');
  }

  const user = await findManagedUser(req.params.id);
  if (user.status !== 'pending') {
    throw httpError('This user is already approved');
  }

  user.role = role;
  user.status = 'active';
  await user.save();
  res.json({ user });
}

// PATCH /api/admin/users/:id/deactivate - instead of deleting: the user can't log in
// and disappears from class lists, but their classes, grades and attendance are kept
export async function deactivateUser(req, res) {
  const user = await changeStatus(req.params.id, 'active', 'inactive', 'Only active users can be deactivated');
  res.json({ user });
}

// PATCH /api/admin/users/:id/reactivate - undo a deactivate, everything comes back
export async function reactivateUser(req, res) {
  const user = await changeStatus(req.params.id, 'inactive', 'active', 'This user is not deactivated');
  res.json({ user });
}

// DELETE /api/admin/users/:id - reject a pending registration.
// Approved users are deactivated instead, so their grades and attendance are never lost.
// (A pending user can't be in a class yet, so there is nothing else to clean up.)
export async function deleteUser(req, res) {
  const user = await findManagedUser(req.params.id);
  if (user.status !== 'pending') {
    throw httpError('Approved users can not be deleted. Deactivate them instead.');
  }

  await user.deleteOne();
  res.json({ message: 'Registration rejected' });
}
