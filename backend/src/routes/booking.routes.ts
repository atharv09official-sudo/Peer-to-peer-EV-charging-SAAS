import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { createBookingSchema } from '../validators';

const router = Router();

router.post('/', authenticate, validate(createBookingSchema), BookingController.create);
router.get('/my', authenticate, BookingController.getMyBookings);
router.get('/host', authenticate, BookingController.getHostBookings);

export default router;
