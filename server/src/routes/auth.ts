import { Router } from 'express';
import {
  getMe,
  googleAuth,
  googleAuthSchema,
  login,
  loginSchema,
  register,
  registerSchema,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/register', authLimiter, verifyTurnstile, validate(registerSchema), register);
router.post('/login', authLimiter, verifyTurnstile, validate(loginSchema), login);
router.post('/google', authLimiter, verifyTurnstile, validate(googleAuthSchema), googleAuth);
router.get('/me', authenticate, getMe);

export default router;
