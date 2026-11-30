// What a student sees: only ever their own schedule, grades and attendance.
import Class from '../models/Class.js';
import Lesson from '../models/Lesson.js';
import Attendance from '../models/Attendance.js';
import Grade from '../models/Grade.js';

// Fill in the lesson and its class name for a grade / attendance record
const LESSON_WITH_CLASS = {
  path: 'lesson',
  select: 'title type date startTime endTime class cancelledAt',
  populate: { path: 'class', select: 'name' },
};

// Newest lesson first
function byLessonDateDesc(a, b) {
  const keyA = `${a.lesson.date} ${a.lesson.startTime}`;
  const keyB = `${b.lesson.date} ${b.lesson.startTime}`;
  return keyB.localeCompare(keyA);
}

// Grades and attendance only count for lessons that really took place
function countsForStudent(lesson) {
  return lesson && !lesson.cancelledAt;
}

// Lessons and exams of every class I'm in, sorted by date and time.
// Cancelled and edited lessons are included, so the student sees what changed.
// Archived (finished) classes are left out of the schedule, but their grades and
// attendance still show in my grades and attendance.
export async function listMyLessons(studentId) {
  const classIds = await Class.find({ students: studentId, archivedAt: null }).distinct('_id');
  return Lesson.find({ class: { $in: classIds } })
    .populate('class', 'name')
    .sort({ date: 1, startTime: 1 });
}

// My grades, newest exam first
export async function listMyGrades(studentId) {
  const grades = await Grade.find({ student: studentId }).populate(LESSON_WITH_CLASS);
  return (
    grades
      // Skip cancelled exams, and exams the lecturer turned into regular lessons
      .filter((g) => countsForStudent(g.lesson) && g.lesson.type === 'exam')
      .sort(byLessonDateDesc)
      .map((g) => ({ _id: g._id, score: g.score, lesson: g.lesson }))
  );
}

// My attendance, newest lesson first
export async function listMyAttendance(studentId) {
  const records = await Attendance.find({ student: studentId }).populate(LESSON_WITH_CLASS);
  return records
    .filter((r) => countsForStudent(r.lesson))
    .sort(byLessonDateDesc)
    .map((r) => ({ _id: r._id, status: r.status, lesson: r.lesson }));
}
