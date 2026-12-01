import bcrypt from 'bcryptjs';
import { User, Shop, CustomerProfile } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { signToken } from '../middleware/auth.js';
import { config } from '../config/env.js';
import { findAdminByEmail, findCustomerByIdentifier, findUserByIdentifier, verifyCredentials, revokeToken } from '../services/authService.js';
import { phone as phoneSchema } from '../validators/auth.js';

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  shopId: u.shopId,
  customerProfileId: u.customerProfileId || (u.customerProfile?._id || undefined),
  avatarUrl: u.avatarUrl,
  mustChangePassword: Boolean(u.mustChangePassword),
});

export const adminLogin = asyncHandler(async (req, res) => {
  const rawId = (req.body.identifier || req.body.email || '').trim();
  const { password, remember } = req.body;
  let normalizedPhone;
  try { normalizedPhone = phoneSchema.parse(rawId); } catch { normalizedPhone = undefined; }
  const user = await findAdminByEmail(rawId, normalizedPhone);
  await verifyCredentials(user, password);
  user.lastLoginAt = new Date();
  await user.save();
  const { token, expiresAt } = signToken(user, { remember });
  const pUser = publicUser(user);
  res.json({
    success: true,
    message: 'Welcome back!',
    token,
    user: pUser,
    mustChangePassword: pUser.mustChangePassword,
    data: { token, expiresAt, user: pUser, mustChangePassword: pUser.mustChangePassword },
  });
});

export const customerLogin = asyncHandler(async (req, res) => {
  const { identifier, password, remember } = req.body;
  let normalizedPhone;
  try { normalizedPhone = phoneSchema.parse(identifier); } catch { normalizedPhone = undefined; }
  const user = await findCustomerByIdentifier(identifier, normalizedPhone);
  await verifyCredentials(user, password);

  if (!user.customerProfileId) {
    const profile = await CustomerProfile.findOne({ userId: user._id });
    if (profile) {
      user.customerProfileId = profile._id;
    }
  }

  user.lastLoginAt = new Date();
  await user.save();
  const { token, expiresAt } = signToken(user, { remember });
  const pUser = publicUser(user);
  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: pUser,
    mustChangePassword: pUser.mustChangePassword,
    data: { token, expiresAt, user: pUser, mustChangePassword: pUser.mustChangePassword },
  });
});

/** Unified login: accepts phone number or email for either CUSTOMER or ADMIN */
export const login = asyncHandler(async (req, res) => {
  const { identifier, email, phone, password, remember } = req.body;
  const rawId = (identifier || email || phone || '').trim();
  let normalizedPhone;
  try { normalizedPhone = phoneSchema.parse(rawId); } catch { normalizedPhone = undefined; }
  const user = await findUserByIdentifier(rawId, normalizedPhone);
  await verifyCredentials(user, password);

  if (user.role === 'CUSTOMER' && !user.customerProfileId) {
    const profile = await CustomerProfile.findOne({ userId: user._id });
    if (profile) {
      user.customerProfileId = profile._id;
    }
  }

  user.lastLoginAt = new Date();
  await user.save();
  const { token, expiresAt } = signToken(user, { remember });
  const pUser = publicUser(user);
  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: pUser,
    mustChangePassword: pUser.mustChangePassword,
    data: { token, expiresAt, user: pUser, mustChangePassword: pUser.mustChangePassword },
  });
});

/** Self-service signup: creates a brand-new Shop + its first ADMIN user. */
export const register = asyncHandler(async (req, res) => {
  const { shopName, ownerName, email, phone, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const shop = await Shop.create({ name: shopName, ownerName, email, phone });
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const user = await User.create({ name: ownerName, email, phone, passwordHash, role: 'ADMIN', shopId: shop._id });

  const pUser = publicUser(user);
  res.status(201).json({
    success: true,
    message: 'Shop account created successfully. Please log in to continue.',
    user: pUser,
    data: { user: pUser },
  });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.auth) await revokeToken(req.auth.jti, new Date(req.auth.exp * 1000));
  res.json({ success: true, message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  const pUser = publicUser(req.user);
  if (req.customer) pUser.customerProfileId = req.customer._id;
  res.json({
    success: true,
    data: {
      user: pUser,
      customerId: req.customer?._id || req.user.customerProfileId,
      customerProfile: req.customer,
    },
  });
});

// Demo-safe "forgot password" flow: issues a reset token without email delivery (no SMTP configured).
// In production, wire this to an email/SMS provider and never return the token in the API response.
export const forgotPassword = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'If an account exists for that email or mobile number, password reset instructions would be sent to it.',
  });
});
