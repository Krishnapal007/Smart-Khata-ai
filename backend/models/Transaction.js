import mongoose from 'mongoose';
import { dateKey, monthKey } from '../utils/dates.js';

export const TRANSACTION_CATEGORIES = [
  'Grocery',
  'Dairy',
  'Beverages',
  'Snacks & Biscuits',
  'Spices & Masala',
  'Oil & Dry Fruits',
  'Fruits & Vegetables',
  'Personal Care',
  'Household & Cleaning',
  'Other',
];
export const LEGACY_CATEGORIES = ['Medical', 'Electrical', 'Food', 'Household'];
export const ALL_ALLOWED_CATEGORIES = [...TRANSACTION_CATEGORIES, ...LEGACY_CATEGORIES];
export const CATEGORIES = TRANSACTION_CATEGORIES;
export const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

/**
 * The Transaction collection is the customer ledger. Every udhaar and every payment has
 * exactly one row here, so balance = openingBalance + sum(UDHAAR) - sum(PAYMENT).
 * Rows are never hard-deleted; they are VOIDED so history stays auditable.
 */
const transactionSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerProfile', required: true },
    type: { type: String, enum: ['UDHAAR', 'PAYMENT'], required: true },
    amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than zero'] },
    date: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date },
    description: { type: String, trim: true, maxlength: 300 },
    category: { type: String, enum: ALL_ALLOWED_CATEGORIES },
    notes: { type: String, trim: true, maxlength: 1000 },
    paymentMethod: { type: String, enum: PAYMENT_METHODS },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    status: { type: String, enum: ['ACTIVE', 'VOIDED'], default: 'ACTIVE' },
    voidedAt: Date,
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    voidReason: { type: String, maxlength: 300 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Pre-computed IST buckets: timezone-safe grouping that works on every MongoDB version.
    dateKey: { type: String },
    monthKey: { type: String },
  },
  { timestamps: true }
);

transactionSchema.pre('validate', function setKeys(next) {
  if (this.date) {
    this.dateKey = dateKey(this.date);
    this.monthKey = monthKey(this.date);
  }
  next();
});

transactionSchema.index({ shopId: 1, date: -1 });
transactionSchema.index({ shopId: 1, customerId: 1, date: -1 });
transactionSchema.index({ shopId: 1, type: 1, status: 1, monthKey: 1 });
transactionSchema.index({ shopId: 1, type: 1, status: 1, dueDate: 1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
