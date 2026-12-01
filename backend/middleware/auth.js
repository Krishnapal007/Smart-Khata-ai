import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User, CustomerProfile, RevokedToken } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { randomId } from '../utils/security.js';

export function signToken(user, { remember = false } = {}) {
  const jti = randomId();
  const token = jwt.sign(
    { role: user.role, shopId: String(user.shopId) },
    config.jwtSecret,
    { subject: String(user._id), jwtid: jti, expiresIn: remember ? config.jwtRememberExpiresIn : config.jwtExpiresIn, algorithm: 'HS256' }
  );
  const { exp } = jwt.decode(token);
  return { token, jti, expiresAt: new Date(exp * 1000) };
}

const extractToken = (req) => {
  const h = req.headers.authorization || '';
  const [scheme, token] = h.split(' ');
  return scheme === 'Bearer' && token ? token : null;
};

/** Verifies the JWT, checks revocation, and loads the *current* user from the database. */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized('Please log in to continue');

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch (err) {
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again.' : 'Invalid authentication token');
  }

  if (await RevokedToken.exists({ jti: payload.jti })) throw ApiError.unauthorized('Session has been logged out');

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists');
  if (user.status !== 'ACTIVE') throw ApiError.forbidden('This account is inactive. Please contact the shop owner.', { code: 'ACCOUNT_INACTIVE' });

  req.user = user; // role/shopId always come from the DB, never from the token or request body
  req.auth = { jti: payload.jti, exp: payload.exp };
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden('Insufficient permissions for this resource'));
  next();
};

/** For CUSTOMER users: resolves their own CustomerProfile. Route handlers must use req.customer, never a client-supplied id. */
export const loadCustomerProfile = asyncHandler(async (req, _res, next) => {
  if (req.user.role !== 'CUSTOMER') return next();
  const profile = await CustomerProfile.findOne({ userId: req.user._id, shopId: req.user.shopId });
  if (!profile || profile.status === 'ARCHIVED') throw ApiError.forbidden('Customer profile is not available');
  req.customer = profile;
  next();
});

export const adminOnly = [protect, authorize('ADMIN')];
export const customerOnly = [protect, authorize('CUSTOMER'), loadCustomerProfile];
export const anyUser = [protect, loadCustomerProfile];
