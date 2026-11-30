import { Router } from 'express';
import mongoose from 'mongoose';
import authRouter from './auth.js';
import adminRouter from './admin.js';
import lecturerRouter from './lecturer.js';
import studentRouter from './student.js';
import { createLead } from '../controllers/leadsController.js';
import { contactLimiter } from '../middleware/rateLimit.js';

const router = Router();

// GET /api/health - quick check that the server and the database are up
router.get('/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    db: dbConnected ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

// /api/auth/register, /api/auth/login, /api/auth/me
router.use('/auth', authRouter);

// POST /api/leads - public, the Contact Us form
router.post('/leads', contactLimiter, createLead);

// /api/admin/... - admin only
router.use('/admin', adminRouter);

// /api/lecturer/... - lecturer only
router.use('/lecturer', lecturerRouter);

// /api/student/... - student only
router.use('/student', studentRouter);

export default router;
