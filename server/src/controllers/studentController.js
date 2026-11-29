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

// GET /api/student/lessons - lessons and exams of every class I'm in.
// Cancelled and edited lessons are included, so the student sees what changed.
// Archived (finished) classes are left out of the schedule, but their grades and
// attendance still show in /grades and /attendance.
export async function listMyLessons(req, res) {
  const classIds = await Class.find({ students: req.user._id, archivedAt: null }).distinct('_id');
  const lessons = await Lesson.find({ class: { $in: classIds } })
    .populate('class', 'name')
    .sort({ date: 1, startTime: 1 });
  res.json({ lessons });
}

// GET /api/student/grades - my grades, newest exam first
export async function listMyGrades(req, res) {
  const grades = await Grade.find({ student: req.user._id }).populate(LESSON_WITH_CLASS);
  res.json({
    grades: grades
      // Skip cancelled exams, and exams the lecturer turned into regular lessons
      .filter((g) => countsForStudent(g.lesson) && g.lesson.type === 'exam')
      .sort(byLessonDateDesc)
      .map((g) => ({ _id: g._id, score: g.score, lesson: g.lesson })),
  });
}

// GET /api/student/attendance - my attendance, newest lesson first
export async function listMyAttendance(req, res) {
  const records = await Attendance.find({ student: req.user._id }).populate(LESSON_WITH_CLASS);
  res.json({
    attendance: records
      .filter((r) => countsForStudent(r.lesson))
      .sort(byLessonDateDesc)
      .map((r) => ({ _id: r._id, status: r.status, lesson: r.lesson })),
  });
}
