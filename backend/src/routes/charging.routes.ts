import { Router } from 'express';
import { ChargingController } from '../controllers/charging.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/start', authenticate, ChargingController.start);
router.post('/stop', authenticate, ChargingController.stop);

export default router;
