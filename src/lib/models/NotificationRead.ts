import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotificationRead extends Document {
  userId: Types.ObjectId;
  notificationId: string;
  readAt: Date;
}

const NotificationReadSchema = new Schema<INotificationRead>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  notificationId: { type: String, required: true },
  readAt: { type: Date, default: Date.now },
}, {
  timestamps: false,
});

// Compound index for fast lookups
NotificationReadSchema.index({ userId: 1, notificationId: 1 }, { unique: true });

const NotificationRead = mongoose.models.NotificationRead || mongoose.model<INotificationRead>('NotificationRead', NotificationReadSchema);

export default NotificationRead;
