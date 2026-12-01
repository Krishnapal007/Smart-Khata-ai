
import mongoose from 'mongoose';

const customerProfileSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    code: { type: String, required: true }, // human friendly e.g. SK-0007
    // Name / phone / email are denormalised copies of the linked User so lists and search
    // never need a join. They are kept in sync by customerService.
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 15 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    address: { type: String, trim: true, maxlength: 400 },
    aadhaar: { type: String, trim: true, maxlength: 20 },
    creditLimit: { type: Number, default: 10000, min: 0 },
    paymentTermsType: { type: String, enum: ['DAYS', 'CUSTOM_DATE'], default: 'DAYS' },
    paymentTermsDays: { type: Number, default: 15 },
    paymentDueDate: { type: Date },
    photoUrl: { type: String },
    notes: { type: String, trim: true, maxlength: 1000 },
    openingBalance: { type: Number, default: 0, min: 0 },
    // ARCHIVED = soft-deleted: hidden from lists but ledger history is retained.
    status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'], default: 'ACTIVE' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

customerProfileSchema.index({ shopId: 1, status: 1, name: 1 });
customerProfileSchema.index({ shopId: 1, code: 1 }, { unique: true });
customerProfileSchema.index({ shopId: 1, phone: 1 });

export const CustomerProfile = mongoose.model('CustomerProfile', customerProfileSchema);
