import Class from '../models/Class.js';
import User from '../models/User.js';
import Lesson from '../models/Lesson.js';
import { httpError } from '../utils/httpError.js';

// Fills in the lecturer's and students' names instead of returning only their ids.
// `status` is included so the admin can see who was deactivated.
function withPeople(query) {
  return query
    .populate('lecturer', 'name email status')
    .populate({ path: 'students', select: 'name email status', options: { sort: { name: 1 } } });
}

async function findClass(id) {
  const cls = await Class.findById(id);
  if (!cls) throw httpError('Class not found', 404);
  return cls;
}

// An archived class is frozen: restore it first to change its lecturer or students
function assertNotArchived(cls) {
  if (cls.archivedAt) throw httpError('This class is archived. Restore it first to make changes.');
}

// Make sure the id belongs to an active user with this role
async function assertActiveUser(id, role) {
  const exists = await User.exists({ _id: id, role, status: 'active' });
  if (!exists) throw httpError(`${role === 'lecturer' ? 'Lecturer' : 'Student'} not found`);
}

// "" or null from a <select> means "no lecturer"
function normalizeLecturer(lecturer) {
  return lecturer ? lecturer : null;
}

// Send the class back with names filled in
async function sendClass(res, cls, status = 200) {
  res.status(status).json({ class: await withPeople(Class.findById(cls._id)) });
}

// GET /api/admin/classes - active and archived (the client shows them apart)
export async function listClasses(req, res) {
  const classes = await withPeople(Class.find().sort({ name: 1 }));
  res.json({ classes });
}

// POST /api/admin/classes  { name, lecturer? }
export async function createClass(req, res) {
  const { name } = req.body || {};
  const lecturer = normalizeLecturer(req.body?.lecturer);
  if (lecturer) await assertActiveUser(lecturer, 'lecturer');

  const cls = await Class.create({ name, lecturer });
  await sendClass(res, cls, 201);
}

// PATCH /api/admin/classes/:id  { name?, lecturer? }
// Renaming works for archived classes too (e.g. to free the name for a new class).
export async function updateClass(req, res) {
  const cls = await findClass(req.params.id);
  const { name, lecturer } = req.body || {};

  if (name !== undefined) cls.name = name;
  if (lecturer !== undefined) {
    assertNotArchived(cls);
    const lecturerId = normalizeLecturer(lecturer);
    if (lecturerId) await assertActiveUser(lecturerId, 'lecturer');
    cls.lecturer = lecturerId;
  }

  await cls.save();
  await sendClass(res, cls);
}

// POST /api/admin/classes/:id/archive
export async function archiveClass(req, res) {
  const cls = await findClass(req.params.id);
  if (!cls.archivedAt) {
    cls.archivedAt = new Date();
    await cls.save();
  }
  await sendClass(res, cls);
}

// POST /api/admin/classes/:id/restore - undo an archive
export async function restoreClass(req, res) {
  const cls = await findClass(req.params.id);
  cls.archivedAt = null;
  await cls.save();
  await sendClass(res, cls);
}

// DELETE /api/admin/classes/:id - only for a class that has no lessons yet
// (e.g. created by mistake). Classes with lessons are archived instead,
// so their attendance and grades are never lost.
export async function deleteClass(req, res) {
  const cls = await findClass(req.params.id);
  if (await Lesson.exists({ class: cls._id })) {
    throw httpError('This class already has lessons, so it can not be deleted. Archive it instead.');
  }
  await cls.deleteOne();
  res.json({ message: 'Class deleted' });
}

// POST /api/admin/classes/:id/students  { studentId }
export async function addStudent(req, res) {
  const { studentId } = req.body || {};
  if (!studentId) throw httpError('studentId is required');

  const cls = await findClass(req.params.id);
  assertNotArchived(cls);
  await assertActiveUser(studentId, 'student');

  cls.students.addToSet(studentId);
  await cls.save();
  await sendClass(res, cls);
}

// DELETE /api/admin/classes/:id/students/:studentId
export async function removeStudent(req, res) {
  const cls = await findClass(req.params.id);
  assertNotArchived(cls);

  cls.students.pull(req.params.studentId);
  await cls.save();
  await sendClass(res, cls);
}
