import Class from '../models/Class.js';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { deleteLessons } from '../utils/cleanup.js';

// Fills in the lecturer's and students' names instead of returning only their ids
function withPeople(query) {
  return query
    .populate('lecturer', 'name email')
    .populate({ path: 'students', select: 'name email', options: { sort: { name: 1 } } });
}

async function findClass(id) {
  const cls = await Class.findById(id);
  if (!cls) throw httpError('Class not found', 404);
  return cls;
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

// GET /api/admin/classes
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
  res.status(201).json({ class: await withPeople(Class.findById(cls._id)) });
}

// PATCH /api/admin/classes/:id  { name?, lecturer? }
export async function updateClass(req, res) {
  const cls = await findClass(req.params.id);
  const { name, lecturer } = req.body || {};

  if (name !== undefined) cls.name = name;
  if (lecturer !== undefined) {
    const lecturerId = normalizeLecturer(lecturer);
    if (lecturerId) await assertActiveUser(lecturerId, 'lecturer');
    cls.lecturer = lecturerId;
  }

  await cls.save();
  res.json({ class: await withPeople(Class.findById(cls._id)) });
}

// DELETE /api/admin/classes/:id - also deletes its lessons, attendance and grades
export async function deleteClass(req, res) {
  const cls = await findClass(req.params.id);
  await deleteLessons({ class: cls._id });
  await cls.deleteOne();
  res.json({ message: 'Class deleted' });
}

// POST /api/admin/classes/:id/students  { studentId }
export async function addStudent(req, res) {
  const { studentId } = req.body || {};
  if (!studentId) throw httpError('studentId is required');
  await assertActiveUser(studentId, 'student');

  const cls = await withPeople(
    Class.findByIdAndUpdate(req.params.id, { $addToSet: { students: studentId } }, { new: true })
  );
  if (!cls) throw httpError('Class not found', 404);
  res.json({ class: cls });
}

// DELETE /api/admin/classes/:id/students/:studentId
export async function removeStudent(req, res) {
  const cls = await withPeople(
    Class.findByIdAndUpdate(
      req.params.id,
      { $pull: { students: req.params.studentId } },
      { new: true }
    )
  );
  if (!cls) throw httpError('Class not found', 404);
  res.json({ class: cls });
}
