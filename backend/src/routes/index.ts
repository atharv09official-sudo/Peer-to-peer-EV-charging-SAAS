import { Router } from 'express';
import authRoutes from './auth.routes';
import stationRoutes from './station.routes';
import bookingRoutes from './booking.routes';
import chargingRoutes from './charging.routes';
import paymentRoutes from './payment.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/stations', stationRoutes);
router.use('/bookings', bookingRoutes);
router.use('/charging', chargingRoutes);
router.use('/payments', paymentRoutes);

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

export default router;
