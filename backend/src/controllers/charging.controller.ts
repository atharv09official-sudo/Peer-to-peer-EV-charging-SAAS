import { Response } from 'express';
import { ChargingService } from '../services/charging.service';
import { AuthRequest } from '../middleware/auth';

export class ChargingController {
  static async start(req: AuthRequest, res: Response) {
    try {
      const { bookingId } = req.body;
      const session = await ChargingService.startSession(bookingId, req.userId!);
      res.status(200).json({ success: true, data: session });
    } catch (error: any) {
      res.status(400).json({ success: false, error: { message: error.message } });
    }
  }

  static async stop(req: AuthRequest, res: Response) {
    try {
      const { sessionId } = req.body;
      const session = await ChargingService.stopSession(sessionId, req.userId!);
      res.status(200).json({ success: true, data: session });
    } catch (error: any) {
      res.status(400).json({ success: false, error: { message: error.message } });
    }
  }
}
