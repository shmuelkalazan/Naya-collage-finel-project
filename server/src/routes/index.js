import { Router } from 'express';
import mongoose from 'mongoose';
import authRouter from './auth.js';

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

export default router;
