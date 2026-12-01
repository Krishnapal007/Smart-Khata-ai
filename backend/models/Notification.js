import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'NEW_UDHAAR', 'PAYMENT_RECORDED', 'PAYMENT_REMINDER', 'STATEMENT_GENERATED', // customer
  'NEW_PAYMENT', 'OVERDUE_CUSTOMER', 'HIGH_BALANCE', 'SYSTEM', // admin
];

const notificationSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 600 },
    severity: { type: String, enum: ['info', 'success', 'warning', 'danger'], default: 'info' },
    data: { type: mongoose.Schema.Types.Mixed },
    // Used to make automated notifications idempotent (e.g. one overdue alert per customer per day).
    dedupeKey: { type: String },
    readAt: { type: Date },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true, sparse: true });

export const Notification = mongoose.model('Notification', notificationSchema);
