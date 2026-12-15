import { Router } from 'express';
import {
  createProblem,
  createProblemSchema,
  deleteProblem,
  getProblemById,
  listExternalProblems,
  listProblems,
  syncExternalProblems,
  updateProblem,
  updateProblemSchema,
} from '../controllers/problemController.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', optionalAuthenticate, listProblems);
router.get('/external', optionalAuthenticate, listExternalProblems);
router.get('/:id', optionalAuthenticate, getProblemById);

router.post('/external/sync', authenticate, requireAdmin, syncExternalProblems);
router.post('/', authenticate, requireAdmin, validate(createProblemSchema), createProblem);
router.put('/:id', authenticate, requireAdmin, validate(updateProblemSchema), updateProblem);
router.delete('/:id', authenticate, requireAdmin, deleteProblem);

export default router;
