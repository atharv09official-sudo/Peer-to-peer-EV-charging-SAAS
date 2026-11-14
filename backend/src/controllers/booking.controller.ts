import { Response } from 'express';
import { BookingService } from '../services/booking.service';
import { AuthRequest } from '../middleware/auth';

export class BookingController {
  static async create(req: AuthRequest, res: Response) {
    try {
      const { stationId, startTime, endTime, estimatedEnergyKWh } = req.body;
      const booking = await BookingService.createBooking(
        req.userId!,
        stationId,
        new Date(startTime),
        new Date(endTime),
        estimatedEnergyKWh || 10
      );
      res.status(201).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({ success: false, error: { message: error.message } });
    }
  }

  static async getMyBookings(req: AuthRequest, res: Response) {
    try {
      const bookings = await BookingService.getUserBookings(req.userId!);
      res.status(200).json({ success: true, data: bookings });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: error.message } });
    }
  }

  static async getHostBookings(req: AuthRequest, res: Response) {
    try {
      const bookings = await BookingService.getHostBookings(req.userId!);
      res.status(200).json({ success: true, data: bookings });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: error.message } });
    }
  }
}
