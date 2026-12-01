import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { config } from '../config/env.js';
import { syncCustomerUser } from '../services/customerService.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, phone, address } = req.body;
  const user = await User.findById(req.user._id);

  if (email && email !== user.email) {
    const dup = await User.findOne({ shopId: user.shopId, email, _id: { $ne: user._id } });
    if (dup) throw ApiError.conflict('This email is already in use');
  }
  if (phone && phone !== user.phone) {
    const dup = await User.findOne({ shopId: user.shopId, phone, _id: { $ne: user._id } });
    if (dup) throw ApiError.conflict('This mobile number is already in use');
  }

  user.name = name ?? user.name;
  user.email = email === null ? undefined : email ?? user.email;
  user.phone = phone ?? user.phone;
  await user.save();

  if (user.role === 'CUSTOMER') {
    const { CustomerProfile } = await import('../models/index.js');
    const profile = await CustomerProfile.findOne({ userId: user._id });
    if (profile) {
      profile.name = user.name; profile.phone = user.phone; profile.email = user.email; profile.address = address ?? profile.address;
      await profile.save();
    }
  }

  res.json({ success: true, message: 'Profile updated', data: user });
});

export const updateNotificationPrefs = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { notificationPrefs: { ...req.user.notificationPrefs, ...req.body } } }, { new: true });
  res.json({ success: true, message: 'Preferences updated', data: user.notificationPrefs });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw ApiError.badRequest('Current password is incorrect');
  user.passwordHash = await bcrypt.hash(newPassword, config.bcryptRounds);
  user.mustChangePassword = false;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user._id, { avatarUrl: req.uploadedUrl }, { new: true });
  res.json({ success: true, message: 'Photo updated', data: { avatarUrl: user.avatarUrl } });
});
