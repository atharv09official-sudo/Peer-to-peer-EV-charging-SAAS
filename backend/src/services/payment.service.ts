import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env';
import { Transaction } from '../models/Transaction';
import { Booking } from '../models/Booking';
import mongoose from 'mongoose';

const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

export class PaymentService {
  static async createOrder(bookingId: string, userId: string) {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new Error('Booking not found');

    const amountInPaise = Math.round(booking.pricing.total * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `b_${booking._id}`,
      notes: { bookingId: booking._id.toString(), userId },
    });

    booking.razorpayOrderId = order.id;
    await booking.save();

    await Transaction.create({
      payer: new mongoose.Types.ObjectId(userId),
      booking: booking._id,
      amount: booking.pricing.total,
      currency: 'INR',
      type: 'booking-payment',
      status: 'pending',
      razorpayOrderId: order.id,
    });

    return order;
  }

  static async verifyPayment(orderId: string, paymentId: string, signature: string) {
    const generatedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (generatedSignature !== signature) {
      throw new Error('Invalid payment signature');
    }

    const booking = await Booking.findOneAndUpdate(
      { razorpayOrderId: orderId },
      { status: 'confirmed', razorpayPaymentId: paymentId },
      { new: true }
    );

    await Transaction.findOneAndUpdate(
      { razorpayOrderId: orderId },
      {
        status: 'success',
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
      }
    );

    return booking;
  }
}
