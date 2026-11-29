import Class from '../models/Class.js';
import Lesson from '../models/Lesson.js';
import Attendance, { ATTENDANCE_STATUSES } from '../models/Attendance.js';
import Grade from '../models/Grade.js';
import { httpError } from '../utils/httpError.js';
import { collectStats, studentSummary, classSummary } from '../utils/stats.js';

const LESSON_FIELDS = ['title', 'type', 'date', 'startTime', 'endTime'];
// The class's students, without deactivated ones (their records are kept, just hidden).
// Only for reading: never save() a class loaded this way, or it could lose the hidden students.
const ACTIVE_STUDENTS = {
  path: 'students',
  select: 'name email',
  match: { status: 'active' },
  options: { sort: { name: 1 } },
};

// --- Ownership checks: a lecturer may only touch their own classes ---
// Archived classes are frozen, so for the lecturer they no longer exist.

async function findOwnClass(classId, lecturerId) {
  const cls = await Class.findOne({ _id: classId, lecturer: lecturerId, archivedAt: null });
  if (!cls) throw httpError('Class not found', 404);
  return cls;
}

async function findOwnLesson(lessonId, lecturerId) {
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw httpError('Lesson not found', 404);
  const cls = await findOwnClass(lesson.class, lecturerId);
  return { lesson, cls };
}

// The lesson, and its class with the active students filled in
// (for the attendance and grade sheets)
async function findOwnLessonWithStudents(lessonId, lecturerId) {
  const { lesson, cls } = await findOwnLesson(lessonId, lecturerId);
  await cls.populate(ACTIVE_STUDENTS);
  return { lesson, cls };
}

// A cancelled lesson can't be edited, and attendance / grades can't be saved for it
function assertNotCancelled(lesson) {
  if (lesson.cancelledAt) {
    throw httpError('This lesson is cancelled. Restore it first to make changes.');
  }
}

function pickLessonFields(body = {}) {
  const fields = {};
  for (const key of LESSON_FIELDS) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

// The lesson plus its class name (for page titles and "back" links)
function lessonWithClass(lesson, cls) {
  return { ...lesson.toJSON(), class: { _id: cls._id, name: cls.name } };
}

// Check that `records` is a list and every student in it is an active student of the class.
// `cls` must have its students filled in (findOwnLessonWithStudents).
function parseRecords(body, cls) {
  const records = body?.records;
  if (!Array.isArray(records)) throw httpError('records must be a list');

  const inClass = new Set(cls.students.map((s) => String(s._id)));
  for (const record of records) {
    if (!inClass.has(String(record?.student))) {
      throw httpError('One of the students is not in this class');
    }
  }
  return records;
}

// --- Classes ---

// GET /api/lecturer/classes - my classes
export async function listMyClasses(req, res) {
  const classes = await Class.find({ lecturer: req.user._id, archivedAt: null })
    .populate({ ...ACTIVE_STUDENTS, select: '_id' })
    .sort({ name: 1 });
  res.json({
    classes: classes.map((cls) => ({
      _id: cls._id,
      name: cls.name,
      studentCount: cls.students.length,
    })),
  });
}

// GET /api/lecturer/classes/:id - one of my classes with its students
export async function getMyClass(req, res) {
  const cls = await findOwnClass(req.params.id, req.user._id);
  await cls.populate(ACTIVE_STUDENTS);
  res.json({ class: cls });
}

// GET /api/lecturer/classes/:id/report - every active student's attendance and exam average
export async function getClassReport(req, res) {
  const cls = await findOwnClass(req.params.id, req.user._id);
  await cls.populate(ACTIVE_STUDENTS);
  const stats = await collectStats([cls._id]);

  const students = cls.students.map((s) => ({
    _id: s._id,
    name: s.name,
    email: s.email,
    ...studentSummary(stats.of(cls._id, s._id)),
  }));

  res.json({
    class: { _id: cls._id, name: cls.name },
    lessonCount: stats.lessonCount(cls._id),
    examCount: stats.lessonCount(cls._id, 'exam'),
    summary: classSummary(students),
    students,
  });
}

// --- Lessons and exams ---

// GET /api/lecturer/classes/:id/lessons - sorted by date and time
export async function listLessons(req, res) {
  const cls = await findOwnClass(req.params.id, req.user._id);
  const lessons = await Lesson.find({ class: cls._id }).sort({ date: 1, startTime: 1 });
  res.json({ lessons });
}

// POST /api/lecturer/classes/:id/lessons  { title, type, date, startTime, endTime }
export async function createLesson(req, res) {
  const cls = await findOwnClass(req.params.id, req.user._id);
  const lesson = await Lesson.create({ ...pickLessonFields(req.body), class: cls._id });
  res.status(201).json({ lesson });
}

// PATCH /api/lecturer/lessons/:id  { title?, type?, date?, startTime?, endTime? }
// Remembers what the lesson was before the change, so everyone can see it was edited.
// Grades are kept even if an exam becomes a regular lesson (they are just hidden),
// so changing it back to an exam brings them back.
export async function updateLesson(req, res) {
  const { lesson } = await findOwnLesson(req.params.id, req.user._id);
  assertNotCancelled(lesson);

  const before = Object.fromEntries(LESSON_FIELDS.map((key) => [key, lesson[key]]));
  lesson.set(pickLessonFields(req.body));

  // Saving the form without changing anything doesn't count as an edit
  if (LESSON_FIELDS.some((key) => lesson.isModified(key))) {
    lesson.previous = before;
    lesson.editedAt = new Date();
  }
  await lesson.save();

  res.json({ lesson });
}

// POST /api/lecturer/lessons/:id/cancel - soft delete: the lesson stays in the
// schedule marked "Cancelled", and its attendance and grades are kept
export async function cancelLesson(req, res) {
  const { lesson } = await findOwnLesson(req.params.id, req.user._id);
  if (!lesson.cancelledAt) {
    lesson.cancelledAt = new Date();
    await lesson.save();
  }
  res.json({ lesson });
}

// POST /api/lecturer/lessons/:id/restore - undo a cancel
export async function restoreLesson(req, res) {
  const { lesson } = await findOwnLesson(req.params.id, req.user._id);
  lesson.cancelledAt = null;
  await lesson.save();
  res.json({ lesson });
}

// --- Attendance ---

// `cls` must have its students filled in (findOwnLessonWithStudents)
async function attendanceView(lesson, cls) {
  const records = await Attendance.find({ lesson: lesson._id });
  const statusOf = new Map(records.map((r) => [String(r.student), r.status]));

  return {
    lesson: lessonWithClass(lesson, cls),
    students: cls.students.map((s) => ({
      _id: s._id,
      name: s.name,
      email: s.email,
      status: statusOf.get(String(s._id)) ?? null, // null = not marked yet
    })),
  };
}

// GET /api/lecturer/lessons/:id/attendance
export async function getAttendance(req, res) {
  const { lesson, cls } = await findOwnLessonWithStudents(req.params.id, req.user._id);
  res.json(await attendanceView(lesson, cls));
}

// PUT /api/lecturer/lessons/:id/attendance  { records: [{ student, status }] }
// status null removes the mark
export async function saveAttendance(req, res) {
  const { lesson, cls } = await findOwnLessonWithStudents(req.params.id, req.user._id);
  assertNotCancelled(lesson);
  const records = parseRecords(req.body, cls);

  const ops = records.map(({ student, status }) => {
    const filter = { lesson: lesson._id, student };
    if (status === null) return { deleteOne: { filter } };
    if (!ATTENDANCE_STATUSES.includes(status)) throw httpError('Invalid attendance status');
    return { updateOne: { filter, update: { $set: { status } }, upsert: true } };
  });
  if (ops.length) await Attendance.bulkWrite(ops);

  res.json(await attendanceView(lesson, cls));
}

// --- Grades (exams only) ---

function assertExam(lesson) {
  if (lesson.type !== 'exam') throw httpError('Grades can only be given for exams');
}

// `cls` must have its students filled in (findOwnLessonWithStudents)
async function gradesView(lesson, cls) {
  const grades = await Grade.find({ lesson: lesson._id });
  const scoreOf = new Map(grades.map((g) => [String(g.student), g.score]));

  return {
    lesson: lessonWithClass(lesson, cls),
    students: cls.students.map((s) => ({
      _id: s._id,
      name: s.name,
      email: s.email,
      score: scoreOf.get(String(s._id)) ?? null, // null = no grade yet
    })),
  };
}

// GET /api/lecturer/lessons/:id/grades
export async function getGrades(req, res) {
  const { lesson, cls } = await findOwnLessonWithStudents(req.params.id, req.user._id);
  assertExam(lesson);
  res.json(await gradesView(lesson, cls));
}

// PUT /api/lecturer/lessons/:id/grades  { records: [{ student, score }] }
// score null removes the grade
export async function saveGrades(req, res) {
  const { lesson, cls } = await findOwnLessonWithStudents(req.params.id, req.user._id);
  assertExam(lesson);
  assertNotCancelled(lesson);
  const records = parseRecords(req.body, cls);

  const ops = records.map(({ student, score }) => {
    const filter = { lesson: lesson._id, student };
    if (score === null) return { deleteOne: { filter } };
    if (typeof score !== 'number' || !(score >= 0 && score <= 100)) {
      throw httpError('Scores must be numbers between 0 and 100');
    }
    return { updateOne: { filter, update: { $set: { score } }, upsert: true } };
  });
  if (ops.length) await Grade.bulkWrite(ops);

  res.json(await gradesView(lesson, cls));
}
