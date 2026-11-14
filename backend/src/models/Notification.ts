import mongoose, { Document, Schema, Model } from 'mongoose';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: 'booking' | 'charging' | 'payment' | 'system';
  isRead: boolean;
  link?: string;
  data?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['booking', 'charging', 'payment', 'system'],
      default: 'system',
    },
    isRead: { type: Boolean, default: false, index: true },
    link: { type: String },
    data: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Notification: Model<INotification> = mongoose.model<INotification>('Notification', notificationSchema);
