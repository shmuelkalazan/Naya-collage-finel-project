// HTTP layer for /api/lecturer: reads the request, calls lecturerService, sends the answer.
// The service checks that every class and lesson belongs to the logged-in lecturer.
import * as lecturerService from '../services/lecturerService.js';

// --- Classes ---

// GET /api/lecturer/classes - my classes
export async function listMyClasses(req, res) {
  const classes = await lecturerService.listMyClasses(req.user._id);
  res.json({ classes });
}

// GET /api/lecturer/classes/:id - one of my classes with its students
export async function getMyClass(req, res) {
  const cls = await lecturerService.getMyClass(req.user._id, req.params.id);
  res.json({ class: cls });
}

// GET /api/lecturer/classes/:id/report - every active student's attendance and exam average
export async function getClassReport(req, res) {
  res.json(await lecturerService.getClassReport(req.user._id, req.params.id));
}

// --- Lessons and exams ---

// GET /api/lecturer/classes/:id/lessons
export async function listLessons(req, res) {
  const lessons = await lecturerService.listLessons(req.user._id, req.params.id);
  res.json({ lessons });
}

// POST /api/lecturer/classes/:id/lessons  { title, type, date, startTime, endTime }
export async function createLesson(req, res) {
  const lesson = await lecturerService.createLesson(req.user._id, req.params.id, req.body);
  res.status(201).json({ lesson });
}

// PATCH /api/lecturer/lessons/:id  { title?, type?, date?, startTime?, endTime? }
export async function updateLesson(req, res) {
  const lesson = await lecturerService.updateLesson(req.user._id, req.params.id, req.body);
  res.json({ lesson });
}

// POST /api/lecturer/lessons/:id/cancel
export async function cancelLesson(req, res) {
  const lesson = await lecturerService.cancelLesson(req.user._id, req.params.id);
  req.log.info({ event: 'lesson.cancelled', lessonId: String(lesson._id) }, 'Lesson cancelled');
  res.json({ lesson });
}

// POST /api/lecturer/lessons/:id/restore
export async function restoreLesson(req, res) {
  const lesson = await lecturerService.restoreLesson(req.user._id, req.params.id);
  req.log.info({ event: 'lesson.restored', lessonId: String(lesson._id) }, 'Lesson restored');
  res.json({ lesson });
}

// --- Attendance ---

// GET /api/lecturer/lessons/:id/attendance
export async function getAttendance(req, res) {
  res.json(await lecturerService.getAttendance(req.user._id, req.params.id));
}

// PUT /api/lecturer/lessons/:id/attendance  { records: [{ student, status }] }
export async function saveAttendance(req, res) {
  const records = req.body?.records;
  const result = await lecturerService.saveAttendance(req.user._id, req.params.id, records);
  req.log.info({ event: 'attendance.saved', lessonId: req.params.id, count: records.length }, 'Attendance saved');
  res.json(result);
}

// --- Grades ---

// GET /api/lecturer/lessons/:id/grades
export async function getGrades(req, res) {
  res.json(await lecturerService.getGrades(req.user._id, req.params.id));
}

// PUT /api/lecturer/lessons/:id/grades  { records: [{ student, score }] }
export async function saveGrades(req, res) {
  const records = req.body?.records;
  const result = await lecturerService.saveGrades(req.user._id, req.params.id, records);
  req.log.info({ event: 'grades.saved', lessonId: req.params.id, count: records.length }, 'Grades saved');
  res.json(result);
}
