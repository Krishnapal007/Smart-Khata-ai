import { z } from 'zod';
import { email, password, phone, optionalPhone } from './common.js';

const remember = z.coerce.boolean().optional().default(false);

export const adminLogin = z.object({
  email: z.string().trim().min(1, 'Enter your email or mobile number').max(160).optional(),
  identifier: z.string().trim().min(1, 'Enter your email or mobile number').max(160).optional(),
  password: z.string().min(1, 'Password is required').max(72),
  remember,
}).refine((data) => data.email || data.identifier, {
  message: 'Enter your email or mobile number',
  path: ['email'],
});

export const customerLogin = z.object({
  identifier: z.string().trim().min(3, 'Enter your mobile number or email').max(160),
  password: z.string().min(1, 'Password is required').max(72),
  remember,
});

export const unifiedLogin = z.object({
  identifier: z.string().trim().min(1, 'Enter your mobile number or email').max(160).optional(),
  email: z.string().trim().email().optional(),
  phone: optionalPhone,
  password: z.string().min(1, 'Password is required').max(72),
  remember,
}).refine((data) => data.identifier || data.email || data.phone, {
  message: 'Enter your mobile number or email',
  path: ['identifier'],
});

export const register = z.object({
  shopName: z.string().trim().min(2, 'Shop name is required').max(120),
  ownerName: z.string().trim().min(2, 'Owner name is required').max(120),
  email,
  phone: optionalPhone,
  password,
});

export const forgotPassword = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or mobile number').max(160),
});

export const resetPassword = z.object({
  token: z.string().min(20).max(200),
  password,
});

export { phone };
