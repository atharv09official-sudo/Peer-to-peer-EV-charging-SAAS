import { Router } from 'express';
import { StationController } from '../controllers/station.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { createStationSchema } from '../validators';

const router = Router();

router.get('/', StationController.getAll);
router.get('/nearby', StationController.getNearby);
router.get('/:id', StationController.getById);
router.post('/', authenticate, validate(createStationSchema), StationController.create);

export default router;
