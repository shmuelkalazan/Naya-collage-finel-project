// HTTP layer for /api/student: always the logged-in student's own data.
import * as studentService from '../services/studentService.js';

// GET /api/student/lessons - my schedule
export async function listMyLessons(req, res) {
  const lessons = await studentService.listMyLessons(req.user._id);
  res.json({ lessons });
}

// GET /api/student/grades - my grades, newest exam first
export async function listMyGrades(req, res) {
  const grades = await studentService.listMyGrades(req.user._id);
  res.json({ grades });
}

// GET /api/student/attendance - my attendance, newest lesson first
export async function listMyAttendance(req, res) {
  const attendance = await studentService.listMyAttendance(req.user._id);
  res.json({ attendance });
}
