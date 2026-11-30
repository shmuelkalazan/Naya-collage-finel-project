import { Router } from 'express';
import {
  register,
  login,
  logout,
  me,
  updateMe,
  changePassword,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/logout', logout);

// The logged-in user's own account (any role)
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateMe);
// Wrong current passwords count as failed logins, so they can't be guessed either
router.post('/change-password', requireAuth, loginLimiter, changePassword);

export default router;
