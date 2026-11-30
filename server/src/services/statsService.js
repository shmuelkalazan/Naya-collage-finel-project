// Report numbers (attendance %, averages) shared by the lecturer report and the admin overview.
import Lesson from '../models/Lesson.js';
import Attendance from '../models/Attendance.js';
import Grade from '../models/Grade.js';

// Rounded to one decimal: [80, 85, 92] -> 85.7. null when there is nothing to average.
export function average(numbers) {
  if (numbers.length === 0) return null;
  const sum = numbers.reduce((total, n) => total + n, 0);
  return Math.round((sum / numbers.length) * 10) / 10;
}

// Share of marked lessons the student came to, in whole percent. Late still counts as attending.
// null when nothing was marked yet.
export function attendanceRate({ present, late, absent }) {
  const marked = present + late + absent;
  if (marked === 0) return null;
  return Math.round(((present + late) / marked) * 100);
}

// Attendance counts and exam scores of every student in the given classes, for the reports.
// Only lessons that took place count (not cancelled ones), and only grades of real exams
// (the same rules as the student's own pages).
//   const stats = await collectStats([classId])
//   stats.of(classId, studentId) -> { present, late, absent, scores: [90, 75] }
export async function collectStats(classIds) {
  const lessons = await Lesson.find({ class: { $in: classIds }, cancelledAt: null }).select('class type');
  const classOfLesson = new Map(lessons.map((l) => [String(l._id), String(l.class)]));
  const examIds = lessons.filter((l) => l.type === 'exam').map((l) => l._id);

  const [attendance, grades] = await Promise.all([
    Attendance.find({ lesson: { $in: lessons.map((l) => l._id) } }).select('lesson student status'),
    Grade.find({ lesson: { $in: examIds } }).select('lesson student score'),
  ]);

  // "classId:studentId" -> that student's counts in that class
  const byStudent = new Map();
  const entry = (lessonId, studentId) => {
    const key = `${classOfLesson.get(String(lessonId))}:${studentId}`;
    if (!byStudent.has(key)) byStudent.set(key, { present: 0, late: 0, absent: 0, scores: [] });
    return byStudent.get(key);
  };

  for (const a of attendance) entry(a.lesson, a.student)[a.status] += 1;
  for (const g of grades) entry(g.lesson, g.student).scores.push(g.score);

  const lessonCount = (classId, type) =>
    lessons.filter((l) => String(l.class) === String(classId) && (!type || l.type === type)).length;

  return {
    of: (classId, studentId) =>
      byStudent.get(`${classId}:${studentId}`) ?? { present: 0, late: 0, absent: 0, scores: [] },
    lessonCount,
  };
}

// One student's line in a report
export function studentSummary({ present, late, absent, scores }) {
  return {
    present,
    late,
    absent,
    attendanceRate: attendanceRate({ present, late, absent }),
    examsGraded: scores.length,
    average: average(scores),
  };
}

// Totals for a whole class, from its students' lines
export function classSummary(rows) {
  const total = { present: 0, late: 0, absent: 0 };
  for (const row of rows) {
    total.present += row.present;
    total.late += row.late;
    total.absent += row.absent;
  }
  return {
    attendanceRate: attendanceRate(total),
    // The average of the students' averages, so every student counts the same
    average: average(rows.map((r) => r.average).filter((a) => a !== null)),
  };
}
