import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerProfile', required: true },
    message: { type: String, required: true, maxlength: 600 },
    channel: { type: String, enum: ['IN_APP', 'IN_APP_WHATSAPP'], default: 'IN_APP' },
    template: { type: String, enum: ['FRIENDLY', 'FIRM', 'OVERDUE', 'CUSTOM'], default: 'FRIENDLY' },
    amountDue: { type: Number, required: true },
    dueDate: Date,
    daysOverdue: { type: Number, default: 0 },
    status: { type: String, enum: ['SENT', 'FAILED'], default: 'SENT' },
    automatic: { type: Boolean, default: false },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    sentAt: { type: Date, default: Date.now },
    readAt: Date,
  },
  { timestamps: true }
);

reminderSchema.index({ shopId: 1, customerId: 1, sentAt: -1 });
reminderSchema.index({ shopId: 1, sentAt: -1 });

export const Reminder = mongoose.model('Reminder', reminderSchema);
