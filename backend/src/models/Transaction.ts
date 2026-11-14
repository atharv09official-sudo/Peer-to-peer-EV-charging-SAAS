import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
  payer: mongoose.Types.ObjectId;
  payee?: mongoose.Types.ObjectId;
  booking?: mongoose.Types.ObjectId;
  chargingSession?: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  type: 'booking-payment' | 'host-payout' | 'refund' | 'platform-fee';
  status: 'pending' | 'success' | 'failed' | 'refunded';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    payer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Payer reference is required'],
      index: true,
    },
    payee: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    booking: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      index: true,
    },
    chargingSession: {
      type: Schema.Types.ObjectId,
      ref: 'ChargingSession',
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    type: {
      type: String,
      enum: ['booking-payment', 'host-payout', 'refund', 'platform-fee'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Transaction: Model<ITransaction> = mongoose.model<ITransaction>('Transaction', transactionSchema);
