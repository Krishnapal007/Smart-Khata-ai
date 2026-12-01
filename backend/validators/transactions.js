import { z } from 'zod';
import { objectId, amount, optionalDate, optionalText, pagingQuery, periodQuery, text } from './common.js';
import { CATEGORIES } from '../models/Transaction.js';

export const createUdhaar = z.object({
  customerId: objectId,
  amount,
  date: optionalDate,
  dueDate: optionalDate,
  description: text(300).min(2, 'Add a short description'),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Choose a category' }) }),
  notes: optionalText(1000),
});

export const updateUdhaar = z.object({
  amount: amount.optional(),
  date: optionalDate,
  dueDate: optionalDate,
  description: text(300).min(2).optional(),
  category: z.string().optional(),
  notes: optionalText(1000),
});

export const voidTransaction = z.object({ reason: optionalText(300) }).default({});

export const listTransactions = z.object({
  ...pagingQuery,
  ...periodQuery,
  type: z.enum(['UDHAAR', 'PAYMENT']).optional(),
  customerId: objectId.optional(),
  status: z.enum(['ACTIVE', 'VOIDED']).optional(),
  category: z.string().optional(),
  format: z.enum(['csv', 'excel']).optional(),
});
