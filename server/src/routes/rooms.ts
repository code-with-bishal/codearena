import { Router } from 'express';
import {
  cfHandleSchema,
  createRoom,
  createRoomSchema,
  getRoomState,
  joinRoom,
  saveCfHandle,
  verifyCfSchema,
  verifyCfSubmission,
} from '../controllers/roomController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.post('/', validate(createRoomSchema), createRoom);
router.post('/:code/join', joinRoom);
router.post('/:code/cf-handle', validate(cfHandleSchema), saveCfHandle);
router.post('/:code/verify-cf', validate(verifyCfSchema), verifyCfSubmission);
router.get('/:code', getRoomState);

export default router;
