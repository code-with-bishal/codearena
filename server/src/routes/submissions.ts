import { Router } from 'express';
import {
  practiceSubmissionSchema,
  runPracticeSampleTests,
  runSampleTests,
  submissionSchema,
  submitPracticeSolution,
  submitSolution,
} from '../controllers/submissionController.js';
import { authenticate } from '../middleware/auth.js';
import {
  submissionBurstLimiter,
  submissionWindowLimiter,
} from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.post(
  '/practice/run',
  submissionBurstLimiter,
  submissionWindowLimiter,
  validate(practiceSubmissionSchema),
  runPracticeSampleTests
);

router.post(
  '/practice',
  submissionBurstLimiter,
  submissionWindowLimiter,
  validate(practiceSubmissionSchema),
  submitPracticeSolution
);

router.post(
  '/run',
  submissionBurstLimiter,
  submissionWindowLimiter,
  validate(submissionSchema),
  runSampleTests
);

router.post(
  '/',
  submissionBurstLimiter,
  submissionWindowLimiter,
  validate(submissionSchema),
  submitSolution
);

export default router;
