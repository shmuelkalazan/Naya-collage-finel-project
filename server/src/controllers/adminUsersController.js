// HTTP layer for /api/admin/users: reads the request, calls userService, sends the answer.
// Every change is logged with the admin who made it (req.log adds their id).
import * as userService from '../services/userService.js';

function logChange(req, event, user, message) {
  req.log.info({ event, targetUserId: String(user._id), targetRole: user.role }, message);
}

// GET /api/admin/users?role=student|lecturer&status=pending|active|inactive
export async function listUsers(req, res) {
  const { role, status } = req.query;
  const users = await userService.listUsers({ role, status });
  res.json({ users });
}

// POST /api/admin/users  { name, email, password, role }
export async function createUser(req, res) {
  const user = await userService.createUser(req.body || {});
  logChange(req, 'user.created', user, 'User created');
  res.status(201).json({ user });
}

// PATCH /api/admin/users/:id  { name?, email?, password? }
export async function updateUser(req, res) {
  const { name, email, password } = req.body || {};
  const user = await userService.updateUser(req.params.id, { name, email, password });
  logChange(req, password ? 'user.password_reset' : 'user.updated', user, password ? 'Password reset by admin' : 'User updated');
  res.json({ user });
}

// PATCH /api/admin/users/:id/approve  { role }
export async function approveUser(req, res) {
  const user = await userService.approveUser(req.params.id, req.body?.role);
  logChange(req, 'user.approved', user, 'Registration approved');
  res.json({ user });
}

// PATCH /api/admin/users/:id/deactivate
export async function deactivateUser(req, res) {
  const user = await userService.deactivateUser(req.params.id);
  logChange(req, 'user.deactivated', user, 'User deactivated');
  res.json({ user });
}

// PATCH /api/admin/users/:id/reactivate
export async function reactivateUser(req, res) {
  const user = await userService.reactivateUser(req.params.id);
  logChange(req, 'user.reactivated', user, 'User reactivated');
  res.json({ user });
}

// DELETE /api/admin/users/:id - reject a pending registration
export async function deleteUser(req, res) {
  const user = await userService.rejectRegistration(req.params.id);
  logChange(req, 'user.rejected', user, 'Registration rejected');
  res.json({ message: 'Registration rejected' });
}
