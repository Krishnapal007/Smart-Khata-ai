import bcrypt from 'bcryptjs';
import { User, CustomerProfile } from '../models/index.js';
import { config } from '../config/env.js';
import { generateTempPassword } from '../utils/security.js';
import { ApiError } from '../utils/ApiError.js';

export function generateCustomerInitialPassword(fullName) {
  const rawFirst = (fullName || '').trim().split(/\s+/)[0] || 'Customer';
  const cleanFirst = rawFirst.replace(/[^a-zA-Z0-9]/g, '');
  const normalizedFirst = cleanFirst.length > 0
    ? cleanFirst.charAt(0).toUpperCase() + cleanFirst.slice(1).toLowerCase()
    : 'Customer';
  return `${normalizedFirst}@123`;
}

async function nextCustomerCode(shopId) {
  const count = await CustomerProfile.countDocuments({ shopId });
  return `SK-${String(count + 1).padStart(4, '0')}`;
}

/**
 * Creates a CustomerProfile plus its linked login-capable User account in one operation.
 * Returns { profile, tempPassword, loginId } — tempPassword is shown to the admin exactly once and
 * is never persisted or logged in plain text.
 */
export async function createCustomerWithAccount(shopId, { name, phone, email, address, notes, openingBalance, creditLimit, aadhaar, paymentTermsType, paymentTermsDays, paymentDueDate }, createdBy) {
  if (!phone && !email) throw ApiError.badRequest('Provide at least a mobile number or an email for the customer');

  const normPhone = phone ? phone.trim().replace(/[\s\-()]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '') : undefined;
  const normEmail = email ? email.trim().toLowerCase() : undefined;

  if (normPhone) {
    const existsInShop = await CustomerProfile.findOne({ shopId, phone: normPhone });
    if (existsInShop) throw ApiError.conflict('A customer with this mobile number already exists');
    const existingUser = await User.findOne({ phone: normPhone });
    if (existingUser) {
      if (existingUser.customerProfileId || String(existingUser.shopId) === String(shopId)) {
        throw ApiError.conflict('A customer with this mobile number already exists');
      }
      throw ApiError.conflict('An account with this mobile number already exists');
    }
  }
  if (normEmail) {
    const existsInShop = await CustomerProfile.findOne({ shopId, email: normEmail });
    if (existsInShop) throw ApiError.conflict('A customer with this email already exists');
    const existingUser = await User.findOne({ email: normEmail });
    if (existingUser) {
      if (existingUser.customerProfileId || String(existingUser.shopId) === String(shopId)) {
        throw ApiError.conflict('A customer with this email already exists');
      }
      throw ApiError.conflict('An account with this email already exists');
    }
  }

  const tempPassword = generateCustomerInitialPassword(name);
  const passwordHash = await bcrypt.hash(tempPassword, config.bcryptRounds);

  const user = await User.create({
    name: name.trim(),
    phone: normPhone || undefined,
    email: normEmail || undefined,
    passwordHash,
    role: 'CUSTOMER',
    shopId,
    status: 'ACTIVE',
    authProvider: 'LOCAL',
    mustChangePassword: true,
  });

  try {
    const code = await nextCustomerCode(shopId);
    const profile = await CustomerProfile.create({
      shopId,
      userId: user._id,
      code,
      name: name.trim(),
      phone: normPhone || undefined,
      email: normEmail || undefined,
      address,
      notes,
      aadhaar,
      creditLimit: creditLimit !== undefined ? creditLimit : 10000,
      paymentTermsType: paymentTermsType === 'CUSTOM_DATE' ? 'CUSTOM_DATE' : 'DAYS',
      paymentTermsDays: paymentTermsType === 'CUSTOM_DATE' ? undefined : (paymentTermsDays !== undefined ? Number(paymentTermsDays) : 15),
      paymentDueDate: paymentTermsType === 'CUSTOM_DATE' && paymentDueDate ? new Date(paymentDueDate) : undefined,
      openingBalance: openingBalance || 0,
      createdBy,
    });

    user.customerProfileId = profile._id;
    await user.save();

    return { profile, tempPassword, loginId: normPhone || normEmail };
  } catch (err) {
    // Roll back the auth account if the profile could not be created (e.g. duplicate code race).
    await User.findByIdAndDelete(user._id);
    throw err;
  }
}

/** Keeps User.name/phone/email in sync with the CustomerProfile they are shown alongside. */
export async function syncCustomerUser(profile) {
  await User.updateOne(
    { _id: profile.userId },
    { $set: { name: profile.name, phone: profile.phone || undefined, email: profile.email || undefined, customerProfileId: profile._id } }
  );
}

export async function resetCustomerPassword(profile) {
  const tempPassword = generateCustomerInitialPassword(profile.name);
  const passwordHash = await bcrypt.hash(tempPassword, config.bcryptRounds);
  await User.updateOne({ _id: profile.userId }, { $set: { passwordHash, mustChangePassword: true } });
  return tempPassword;
}
