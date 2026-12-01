import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    ownerName: { type: String, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, trim: true, maxlength: 20 },
    address: { type: String, trim: true, maxlength: 400 },
    logoUrl: { type: String, trim: true },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    settings: {
      reminderCooldownHours: { type: Number, default: 24, min: 0, max: 720 },
      defaultCreditDays: { type: Number, default: 15, min: 0, max: 365 },
      highBalanceThreshold: { type: Number, default: 10000, min: 0 },
      allowOverpayment: { type: Boolean, default: false },
      autoRemindOverdue: { type: Boolean, default: false },
      reminderTemplate: {
        type: String,
        maxlength: 600,
        default: 'Hello {name}, your outstanding balance is {amount}. Please make the payment at your convenience. Thank you.',
      },
      notifications: {
        newPayment: { type: Boolean, default: true },
        overdueCustomer: { type: Boolean, default: true },
        highBalance: { type: Boolean, default: true },
      },
    },
  },
  { timestamps: true }
);

export const Shop = mongoose.model('Shop', shopSchema);
