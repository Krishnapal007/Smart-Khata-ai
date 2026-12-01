import mongoose from 'mongoose';
import { PAYMENT_METHODS } from './Transaction.js';
import { dateKey, monthKey } from '../utils/dates.js';

const paymentSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerProfile', required: true },
    // Optional: the udhaar entry this payment was made against (informational; balances
    // are always computed customer-wide).
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
    ledgerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }, // the PAYMENT ledger row
    receiptNo: { type: String, required: true },
    amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than zero'] },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    reference: { type: String, trim: true, maxlength: 80 },
    date: { type: Date, required: true, default: Date.now },
    notes: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['COMPLETED', 'VOIDED'], default: 'COMPLETED' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: String,
    monthKey: String,
  },
  { timestamps: true }
);

paymentSchema.pre('validate', function setKeys(next) {
  if (this.date) {
    this.dateKey = dateKey(this.date);
    this.monthKey = monthKey(this.date);
  }
  next();
});

paymentSchema.index({ shopId: 1, date: -1 });
paymentSchema.index({ shopId: 1, customerId: 1, date: -1 });
paymentSchema.index({ shopId: 1, receiptNo: 1 }, { unique: true });
paymentSchema.index({ shopId: 1, status: 1, monthKey: 1, method: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
