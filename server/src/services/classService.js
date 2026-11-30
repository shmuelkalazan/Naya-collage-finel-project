// Classes, managed by the admin: their lecturer, their students, archiving.
import Class from '../models/Class.js';
import User from '../models/User.js';
import Lesson from '../models/Lesson.js';
import { httpError } from '../utils/httpError.js';

// The class with the lecturer's and students' names filled in instead of only their ids.
// `status` is included so the admin can see who was deactivated.
function withPeople(query) {
  return query
    .populate('lecturer', 'name email status')
    .populate({ path: 'students', select: 'name email status', options: { sort: { name: 1 } } });
}

function findClassWithPeople(id) {
  return withPeople(Class.findById(id));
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

// Active and archived (the client shows them apart)
export function listClasses() {
  return withPeople(Class.find().sort({ name: 1 }));
}

export async function createClass({ name, lecturer }) {
  const lecturerId = normalizeLecturer(lecturer);
  if (lecturerId) await assertActiveUser(lecturerId, 'lecturer');

  const cls = await Class.create({ name, lecturer: lecturerId });
  return findClassWithPeople(cls._id);
}

// Renaming works for archived classes too (e.g. to free the name for a new class)
export async function updateClass(id, { name, lecturer }) {
  const cls = await findClass(id);

  if (name !== undefined) cls.name = name;
  if (lecturer !== undefined) {
    assertNotArchived(cls);
    const lecturerId = normalizeLecturer(lecturer);
    if (lecturerId) await assertActiveUser(lecturerId, 'lecturer');
    cls.lecturer = lecturerId;
  }

  await cls.save();
  return findClassWithPeople(cls._id);
}

// Instead of deleting a finished class: hidden from its lecturer and the schedule,
// but the students keep its grades and attendance
export async function archiveClass(id) {
  const cls = await findClass(id);
  if (!cls.archivedAt) {
    cls.archivedAt = new Date();
    await cls.save();
  }
  return findClassWithPeople(cls._id);
}

// Undo an archive
export async function restoreClass(id) {
  const cls = await findClass(id);
  cls.archivedAt = null;
  await cls.save();
  return findClassWithPeople(cls._id);
}

// Only for a class with no lessons yet (e.g. created by mistake). Classes with lessons
// are archived instead, so their attendance and grades are never lost.
export async function deleteClass(id) {
  const cls = await findClass(id);
  if (await Lesson.exists({ class: cls._id })) {
    throw httpError('This class already has lessons, so it can not be deleted. Archive it instead.');
  }
  await cls.deleteOne();
  return cls;
}

export async function addStudent(classId, studentId) {
  if (!studentId) throw httpError('studentId is required');

  const cls = await findClass(classId);
  assertNotArchived(cls);
  await assertActiveUser(studentId, 'student');

  cls.students.addToSet(studentId);
  await cls.save();
  return findClassWithPeople(cls._id);
}

export async function removeStudent(classId, studentId) {
  const cls = await findClass(classId);
  assertNotArchived(cls);

  cls.students.pull(studentId);
  await cls.save();
  return findClassWithPeople(cls._id);
}
