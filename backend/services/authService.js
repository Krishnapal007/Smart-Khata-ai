import bcrypt from 'bcryptjs';
import { User, RevokedToken } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

export async function findAdminByIdentifier(identifier, phoneNormalized) {
  const trimmed = String(identifier || '').trim();
  const or = [{ email: trimmed.toLowerCase() }, { phone: trimmed }];
  if (phoneNormalized && phoneNormalized !== trimmed) {
    or.push({ phone: phoneNormalized });
  }
  return User.findOne({ role: 'ADMIN', $or: or }).select('+passwordHash');
}

export async function findAdminByEmail(email) {
  return findAdminByIdentifier(email);
}

/** Customer identifier can be a phone number OR an email; both are checked. */
export async function findCustomerByIdentifier(identifier, phoneNormalized) {
  const trimmed = String(identifier || '').trim();
  const or = [{ email: trimmed.toLowerCase() }, { phone: trimmed }];
  if (phoneNormalized && phoneNormalized !== trimmed) {
    or.push({ phone: phoneNormalized });
  }
  return User.findOne({ role: 'CUSTOMER', $or: or }).select('+passwordHash');
}

/** Generic identifier lookup across all roles (supports email, raw phone, normalized phone). */
export async function findUserByIdentifier(identifier, phoneNormalized) {
  const trimmed = String(identifier || '').trim();
  const or = [{ email: trimmed.toLowerCase() }, { phone: trimmed }];
  if (phoneNormalized && phoneNormalized !== trimmed) {
    or.push({ phone: phoneNormalized });
  }
  return User.findOne({ $or: or }).select('+passwordHash');
}

export async function verifyCredentials(user, plainPassword) {
  if (!user) throw ApiError.unauthorized('Invalid credentials');
  if (user.status !== 'ACTIVE') throw ApiError.forbidden('This account is inactive. Please contact the shop owner.', { code: 'ACCOUNT_INACTIVE' });
  const ok = await bcrypt.compare(plainPassword, user.passwordHash);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');
  return user;
}

export async function revokeToken(jti, expiresAt) {
  try {
    await RevokedToken.create({ jti, expiresAt });
  } catch {
    /* already revoked - fine */
  }
}
