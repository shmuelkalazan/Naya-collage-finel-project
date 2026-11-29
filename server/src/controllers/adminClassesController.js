// HTTP layer for /api/admin/classes: reads the request, calls classService, sends the answer.
import * as classService from '../services/classService.js';

function logChange(req, event, cls, message, extra = {}) {
  req.log.info({ event, classId: String(cls._id), ...extra }, message);
}

// GET /api/admin/classes
export async function listClasses(req, res) {
  const classes = await classService.listClasses();
  res.json({ classes });
}

// POST /api/admin/classes  { name, lecturer? }
export async function createClass(req, res) {
  const { name, lecturer } = req.body || {};
  const cls = await classService.createClass({ name, lecturer });
  logChange(req, 'class.created', cls, 'Class created');
  res.status(201).json({ class: cls });
}

// PATCH /api/admin/classes/:id  { name?, lecturer? }
export async function updateClass(req, res) {
  const { name, lecturer } = req.body || {};
  const cls = await classService.updateClass(req.params.id, { name, lecturer });
  logChange(req, 'class.updated', cls, 'Class updated');
  res.json({ class: cls });
}

// POST /api/admin/classes/:id/archive
export async function archiveClass(req, res) {
  const cls = await classService.archiveClass(req.params.id);
  logChange(req, 'class.archived', cls, 'Class archived');
  res.json({ class: cls });
}

// POST /api/admin/classes/:id/restore
export async function restoreClass(req, res) {
  const cls = await classService.restoreClass(req.params.id);
  logChange(req, 'class.restored', cls, 'Class restored');
  res.json({ class: cls });
}

// DELETE /api/admin/classes/:id - only for a class with no lessons yet
export async function deleteClass(req, res) {
  const cls = await classService.deleteClass(req.params.id);
  logChange(req, 'class.deleted', cls, 'Class deleted', { name: cls.name });
  res.json({ message: 'Class deleted' });
}

// POST /api/admin/classes/:id/students  { studentId }
export async function addStudent(req, res) {
  const studentId = req.body?.studentId;
  const cls = await classService.addStudent(req.params.id, studentId);
  logChange(req, 'class.student_added', cls, 'Student added to class', { studentId });
  res.json({ class: cls });
}

// DELETE /api/admin/classes/:id/students/:studentId
export async function removeStudent(req, res) {
  const { studentId } = req.params;
  const cls = await classService.removeStudent(req.params.id, studentId);
  logChange(req, 'class.student_removed', cls, 'Student removed from class', { studentId });
  res.json({ class: cls });
}
