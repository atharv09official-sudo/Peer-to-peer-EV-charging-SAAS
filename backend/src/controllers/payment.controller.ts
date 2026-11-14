import { Response } from 'express';
import { PaymentService } from '../services/payment.service';
import { AuthRequest } from '../middleware/auth';

export class PaymentController {
  static async createOrder(req: AuthRequest, res: Response) {
    try {
      const { bookingId } = req.body;
      const order = await PaymentService.createOrder(bookingId, req.userId!);
      res.status(200).json({ success: true, data: order });
    } catch (error: any) {
      res.status(400).json({ success: false, error: { message: error.message } });
    }
  }

  static async verifyPayment(req: AuthRequest, res: Response) {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      const booking = await PaymentService.verifyPayment(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      );
      res.status(200).json({ success: true, data: booking });
    } catch (error: any) {
      res.status(400).json({ success: false, error: { message: error.message } });
    }
  }
}
