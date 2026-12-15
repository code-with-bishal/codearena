import { Router } from 'express';
import { getAnalyticsSummary, recordVisit } from '../controllers/analyticsController.js';

const router = Router();

router.post('/visit', recordVisit);
router.get('/summary', getAnalyticsSummary);

export default router;
