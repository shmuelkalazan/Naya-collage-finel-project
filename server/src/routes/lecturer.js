import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  listMyClasses,
  getMyClass,
  getClassReport,
  listLessons,
  createLesson,
  updateLesson,
  cancelLesson,
  restoreLesson,
  getAttendance,
  saveAttendance,
  getGrades,
  saveGrades,
} from '../controllers/lecturerController.js';

const router = Router();

// Every route in this file is for logged-in lecturers only,
// and each one checks that the class belongs to the lecturer.
router.use(requireAuth, requireRole('lecturer'));

// My classes and their students
router.get('/classes', listMyClasses);
router.get('/classes/:id', getMyClass);
// Attendance and grade average of each student
router.get('/classes/:id/report', getClassReport);

// Lessons and exams of a class
router.get('/classes/:id/lessons', listLessons);
router.post('/classes/:id/lessons', createLesson);
router.patch('/lessons/:id', updateLesson);
// Lessons are never really deleted - they are cancelled (and can be restored)
router.post('/lessons/:id/cancel', cancelLesson);
router.post('/lessons/:id/restore', restoreLesson);

// Attendance of a lesson
router.get('/lessons/:id/attendance', getAttendance);
router.put('/lessons/:id/attendance', saveAttendance);

// Grades of an exam
router.get('/lessons/:id/grades', getGrades);
router.put('/lessons/:id/grades', saveGrades);

export default router;
