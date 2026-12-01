import mongoose from 'mongoose';

export const ROLES = { ADMIN: 'ADMIN', CUSTOMER: 'CUSTOMER' };

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // email / phone are optional individually (at least one is enforced in the service layer).
    // Unique + sparse: the field must be *absent* (not null) when not provided.
    email: { type: String, trim: true, lowercase: true, maxlength: 160, unique: true, sparse: true },
    phone: { type: String, trim: true, maxlength: 15, unique: true, sparse: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true, index: true },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    customerProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerProfile', index: true },
    authProvider: { type: String, enum: ['LOCAL', 'GOOGLE'], default: 'LOCAL' },
    avatarUrl: { type: String },
    mustChangePassword: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
    notificationPrefs: {
      // Customer preferences (admin preferences live on Shop.settings.notifications)
      newUdhaar: { type: Boolean, default: true },
      paymentRecorded: { type: Boolean, default: true },
      reminders: { type: Boolean, default: true },
      statements: { type: Boolean, default: true },
    },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.resetTokenHash;
    delete ret.resetTokenExpires;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
