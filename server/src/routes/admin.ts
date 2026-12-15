import { Router } from 'express';
import { getAdminProblemById } from '../controllers/problemController.js';
import { authenticate } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

const router = Router();

router.get('/problems/:id', authenticate, requireAdmin, getAdminProblemById);

export default router;
