import { z } from 'zod';
import { pagingQuery, phone, optionalEmail, optionalText, email, optionalDate } from './common.js';
import { startOfDayIST } from '../utils/dates.js';

const openingBalance = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? 0 : v),
  z.coerce.number().min(0, 'Opening balance cannot be negative').max(10_000_000).transform((v) => Math.round(v * 100) / 100)
);

const creditLimit = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? 10000 : v),
  z.coerce.number().min(0, 'Credit limit cannot be negative').max(10_000_000).transform((v) => Math.round(v * 100) / 100)
);

const optionalCreditLimit = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? undefined : v),
  z.coerce.number().min(0, 'Credit limit cannot be negative').max(10_000_000).transform((v) => Math.round(v * 100) / 100).optional()
);

export const createCustomer = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(120),
  phone,
  email: optionalEmail,
  address: optionalText(400),
  aadhaar: optionalText(20),
  creditLimit: creditLimit.optional(),
  notes: optionalText(1000),
  openingBalance,
  paymentTermsType: z.enum(['DAYS', 'CUSTOM_DATE']).default('DAYS'),
  paymentTermsDays: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? 15 : Number(v)),
    z.number().int().refine((v) => [7, 15, 30].includes(v), 'Payment terms days must be 7, 15, or 30')
  ).optional().default(15),
  paymentDueDate: optionalDate,
}).superRefine((data, ctx) => {
  if (data.paymentTermsType === 'CUSTOM_DATE') {
    if (!data.paymentDueDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['paymentDueDate'],
        message: 'Due date is required for custom date',
      });
    } else {
      const today = startOfDayIST(new Date());
      if (startOfDayIST(data.paymentDueDate) < today) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['paymentDueDate'],
          message: 'Due date cannot be earlier than today',
        });
      }
    }
  }
});

export const updateCustomer = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: phone.optional(),
  email: z.preprocess((v) => (v === '' ? null : v), email.nullable().optional()),
  address: optionalText(400),
  aadhaar: optionalText(20),
  creditLimit: optionalCreditLimit,
  notes: optionalText(1000),
  paymentTermsType: z.enum(['DAYS', 'CUSTOM_DATE']).optional(),
  paymentTermsDays: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : Number(v)),
    z.number().int().refine((v) => [7, 15, 30].includes(v), 'Payment terms days must be 7, 15, or 30').optional()
  ),
  paymentDueDate: optionalDate,
});

export const setStatus = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']) });

export const listCustomers = z.object({
  ...pagingQuery,
  status: z.enum(['ACTIVE', 'INACTIVE', 'ALL']).optional(),
  balance: z.enum(['all', 'due', 'overdue', 'clear']).optional(),
});
