import { z } from 'zod';
import mongoose from 'mongoose';

export const objectId = z
  .string({ required_error: 'ID is required' })
  .refine((v) => mongoose.isValidObjectId(v) && String(new mongoose.Types.ObjectId(v)) === v, 'Invalid ID');

export const idParam = z.object({ id: objectId });

// Indian mobile numbers: accepts "98765 43210", "+91-98765-43210", "09876543210" and normalises to 10 digits.
export const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-()]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''))
  .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit mobile number');

export const optionalPhone = z.preprocess((v) => (v === '' || v === null ? undefined : v), phone.optional());
export const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(160);
export const optionalEmail = z.preprocess((v) => (v === '' || v === null ? undefined : v), email.optional());

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Password must include at least one letter and one number');

export const amount = z.coerce
  .number({ invalid_type_error: 'Enter a valid amount' })
  .finite()
  .gt(0, 'Amount must be greater than zero')
  .max(10_000_000, 'Amount is too large')
  .transform((v) => Math.round(v * 100) / 100);

export const optionalDate = z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.date({ invalid_type_error: 'Enter a valid date' }).optional());

export const text = (max = 300) => z.string().trim().max(max);
export const optionalText = (max = 300) => z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().trim().max(max).optional());

export const pagingQuery = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().max(40).optional(),
  search: z.string().trim().max(80).optional(),
};

export const periodQuery = {
  period: z.enum(['today', 'week', 'month', 'lastMonth', 'year', 'custom', 'all']).optional(),
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
};
