import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { listMyLessons, listMyGrades, listMyAttendance } from '../controllers/studentController.js';

const router = Router();

// Every route in this file is for logged-in students only,
// and only ever returns the student's own data.
router.use(requireAuth, requireRole('student'));

router.get('/lessons', listMyLessons);
router.get('/grades', listMyGrades);
router.get('/attendance', listMyAttendance);

export default router;
