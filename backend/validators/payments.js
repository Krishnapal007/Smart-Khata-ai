import { z } from 'zod';
import { objectId, amount, optionalDate, optionalText, pagingQuery, periodQuery } from './common.js';
import { PAYMENT_METHODS } from '../models/Transaction.js';

export const createPayment = z.object({
  customerId: objectId,
  amount,
  date: optionalDate,
  method: z.enum(PAYMENT_METHODS, { errorMap: () => ({ message: 'Choose a payment method' }) }),
  reference: optionalText(80),
  notes: optionalText(1000),
  transactionId: z.preprocess((v) => (v === '' ? undefined : v), objectId.optional()),
});

export const listPayments = z.object({
  ...pagingQuery,
  ...periodQuery,
  customerId: objectId.optional(),
  method: z.enum(PAYMENT_METHODS).optional(),
  status: z.enum(['COMPLETED', 'VOIDED']).optional(),
});
