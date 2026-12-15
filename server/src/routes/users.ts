import { Router } from 'express';
import { getUserMatches, getUserStats } from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/:id/matches', getUserMatches);
router.get('/:id/stats', getUserStats);

export default router;
