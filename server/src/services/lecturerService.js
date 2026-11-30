// What a lecturer does with their own classes: lessons, attendance, grades and the report.
// Every function takes the lecturer's id first and checks that the class is theirs.
import Class from '../models/Class.js';
import Lesson from '../models/Lesson.js';
import Attendance, { ATTENDANCE_STATUSES } from '../models/Attendance.js';
import Grade from '../models/Grade.js';
import { httpError } from '../utils/httpError.js';
import { collectStats, studentSummary, classSummary } from './statsService.js';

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

async function findOwnClass(lecturerId, classId) {
  const cls = await Class.findOne({ _id: classId, lecturer: lecturerId, archivedAt: null });
  if (!cls) throw httpError('Class not found', 404);
  return cls;
}

async function findOwnLesson(lecturerId, lessonId) {
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw httpError('Lesson not found', 404);
  const cls = await findOwnClass(lecturerId, lesson.class);
  return { lesson, cls };
}

// The lesson, and its class with the active students filled in
// (for the attendance and grade sheets)
async function findOwnLessonWithStudents(lecturerId, lessonId) {
  const { lesson, cls } = await findOwnLesson(lecturerId, lessonId);
  await cls.populate(ACTIVE_STUDENTS);
  return { lesson, cls };
}

// A cancelled lesson can't be edited, and attendance / grades can't be saved for it
function assertNotCancelled(lesson) {
  if (lesson.cancelledAt) {
    throw httpError('This lesson is cancelled. Restore it first to make changes.');
  }
}

function assertExam(lesson) {
  if (lesson.type !== 'exam') throw httpError('Grades can only be given for exams');
}

// Only the lesson fields - never `class`, so a lesson can't be moved into someone else's class
function pickLessonFields(data = {}) {
  const fields = {};
  for (const key of LESSON_FIELDS) {
    if (data[key] !== undefined) fields[key] = data[key];
  }
  return fields;
}

// The lesson plus its class name (for page titles and "back" links)
function lessonWithClass(lesson, cls) {
  return { ...lesson.toJSON(), class: { _id: cls._id, name: cls.name } };
}

// Check that `records` is a list and every student in it is an active student of the class.
// `cls` must have its students filled in (findOwnLessonWithStudents).
function checkRecords(records, cls) {
  if (!Array.isArray(records)) throw httpError('records must be a list');

  const inClass = new Set(cls.students.map((s) => String(s._id)));
  for (const record of records) {
    if (!inClass.has(String(record?.student))) {
      throw httpError('One of the students is not in this class');
    }
  }
}

// One row per active student, with `valueOf(studentId)` added under `key` (null = nothing yet)
function sheet(lesson, cls, key, valueOf) {
  return {
    lesson: lessonWithClass(lesson, cls),
    students: cls.students.map((s) => ({
      _id: s._id,
      name: s.name,
      email: s.email,
      [key]: valueOf.get(String(s._id)) ?? null,
    })),
  };
}

// --- Classes ---

export async function listMyClasses(lecturerId) {
  const classes = await Class.find({ lecturer: lecturerId, archivedAt: null })
    .populate({ ...ACTIVE_STUDENTS, select: '_id' })
    .sort({ name: 1 });
  return classes.map((cls) => ({ _id: cls._id, name: cls.name, studentCount: cls.students.length }));
}

// One of my classes with its students
export async function getMyClass(lecturerId, classId) {
  const cls = await findOwnClass(lecturerId, classId);
  await cls.populate(ACTIVE_STUDENTS);
  return cls;
}

// Every active student's attendance and exam average
export async function getClassReport(lecturerId, classId) {
  const cls = await getMyClass(lecturerId, classId);
  const stats = await collectStats([cls._id]);

  const students = cls.students.map((s) => ({
    _id: s._id,
    name: s.name,
    email: s.email,
    ...studentSummary(stats.of(cls._id, s._id)),
  }));

  return {
    class: { _id: cls._id, name: cls.name },
    lessonCount: stats.lessonCount(cls._id),
    examCount: stats.lessonCount(cls._id, 'exam'),
    summary: classSummary(students),
    students,
  };
}

// --- Lessons and exams ---

// Sorted by date and time
export async function listLessons(lecturerId, classId) {
  const cls = await findOwnClass(lecturerId, classId);
  return Lesson.find({ class: cls._id }).sort({ date: 1, startTime: 1 });
}

export async function createLesson(lecturerId, classId, data) {
  const cls = await findOwnClass(lecturerId, classId);
  return Lesson.create({ ...pickLessonFields(data), class: cls._id });
}

// Remembers what the lesson was before the change, so everyone can see it was edited.
// Grades are kept even if an exam becomes a regular lesson (they are just hidden),
// so changing it back to an exam brings them back.
export async function updateLesson(lecturerId, lessonId, data) {
  const { lesson } = await findOwnLesson(lecturerId, lessonId);
  assertNotCancelled(lesson);

  const before = Object.fromEntries(LESSON_FIELDS.map((key) => [key, lesson[key]]));
  lesson.set(pickLessonFields(data));

  // Saving the form without changing anything doesn't count as an edit
  if (LESSON_FIELDS.some((key) => lesson.isModified(key))) {
    lesson.previous = before;
    lesson.editedAt = new Date();
  }
  await lesson.save();
  return lesson;
}

// Soft delete: the lesson stays in the schedule marked "Cancelled",
// and its attendance and grades are kept
export async function cancelLesson(lecturerId, lessonId) {
  const { lesson } = await findOwnLesson(lecturerId, lessonId);
  if (!lesson.cancelledAt) {
    lesson.cancelledAt = new Date();
    await lesson.save();
  }
  return lesson;
}

// Undo a cancel
export async function restoreLesson(lecturerId, lessonId) {
  const { lesson } = await findOwnLesson(lecturerId, lessonId);
  lesson.cancelledAt = null;
  await lesson.save();
  return lesson;
}

// --- Attendance ---

async function attendanceSheet(lesson, cls) {
  const records = await Attendance.find({ lesson: lesson._id });
  return sheet(lesson, cls, 'status', new Map(records.map((r) => [String(r.student), r.status])));
}

export async function getAttendance(lecturerId, lessonId) {
  const { lesson, cls } = await findOwnLessonWithStudents(lecturerId, lessonId);
  return attendanceSheet(lesson, cls);
}

// records: [{ student, status: 'present' | 'late' | 'absent' | null }] - null removes the mark.
// Every record is checked before anything is saved.
export async function saveAttendance(lecturerId, lessonId, records) {
  const { lesson, cls } = await findOwnLessonWithStudents(lecturerId, lessonId);
  assertNotCancelled(lesson);
  checkRecords(records, cls);

  const ops = records.map(({ student, status }) => {
    const filter = { lesson: lesson._id, student };
    if (status === null) return { deleteOne: { filter } };
    if (!ATTENDANCE_STATUSES.includes(status)) throw httpError('Invalid attendance status');
    return { updateOne: { filter, update: { $set: { status } }, upsert: true } };
  });
  if (ops.length) await Attendance.bulkWrite(ops);

  return attendanceSheet(lesson, cls);
}

// --- Grades (exams only) ---

async function gradeSheet(lesson, cls) {
  const grades = await Grade.find({ lesson: lesson._id });
  return sheet(lesson, cls, 'score', new Map(grades.map((g) => [String(g.student), g.score])));
}

export async function getGrades(lecturerId, lessonId) {
  const { lesson, cls } = await findOwnLessonWithStudents(lecturerId, lessonId);
  assertExam(lesson);
  return gradeSheet(lesson, cls);
}

// records: [{ student, score: 0-100 | null }] - null removes the grade.
// Every record is checked before anything is saved.
export async function saveGrades(lecturerId, lessonId, records) {
  const { lesson, cls } = await findOwnLessonWithStudents(lecturerId, lessonId);
  assertExam(lesson);
  assertNotCancelled(lesson);
  checkRecords(records, cls);

  const ops = records.map(({ student, score }) => {
    const filter = { lesson: lesson._id, student };
    if (score === null) return { deleteOne: { filter } };
    if (typeof score !== 'number' || !(score >= 0 && score <= 100)) {
      throw httpError('Scores must be numbers between 0 and 100');
    }
    return { updateOne: { filter, update: { $set: { score } }, upsert: true } };
  });
  if (ops.length) await Grade.bulkWrite(ops);

  return gradeSheet(lesson, cls);
}
