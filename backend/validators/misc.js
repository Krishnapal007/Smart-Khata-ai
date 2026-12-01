import { z } from 'zod';
import { objectId, optionalText, pagingQuery, periodQuery, phone, optionalPhone, email, password, optionalEmail } from './common.js';

export const createReminder = z.object({
  customerId: objectId,
  template: z.enum(['FRIENDLY', 'FIRM', 'OVERDUE', 'CUSTOM']).default('FRIENDLY'),
  message: optionalText(600),
});

export const listReminders = z.object({
  ...pagingQuery,
  customerId: objectId.optional(),
});

export const reminderOverview = z.object({
  ...pagingQuery,
  filter: z.enum(['all', 'overdue', 'never', 'cooldown']).optional(),
});

export const listNotifications = z.object({
  ...pagingQuery,
  unread: z.enum(['true', 'false']).optional(),
});

export const reportQuery = z.object({
  ...periodQuery,
  format: z.enum(['csv', 'excel', 'pdf']).optional(),
  kind: z.enum(['summary', 'transactions', 'outstanding']).optional(),
});

export const aiInsightsBody = z.object({
  scope: z.enum(['BUSINESS', 'CUSTOMER']).default('BUSINESS'),
  customerId: objectId.optional(),
  refresh: z.coerce.boolean().optional().default(false),
});

export const aiQueryBody = z.object({
  question: z.string().trim().min(3, 'Ask a question of at least 3 characters').max(300),
});

export const searchQuery = z.object({ q: z.string().trim().min(2, 'Type at least 2 characters').max(60) });

export const shopUpdate = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  ownerName: z.string().trim().min(2).max(120).optional(),
  email: optionalEmail,
  phone: optionalPhone,
  address: optionalText(400),
  currency: z.enum(['INR']).optional(),
  settings: z
    .object({
      reminderCooldownHours: z.coerce.number().min(0).max(720).optional(),
      defaultCreditDays: z.coerce.number().int().min(0).max(365).optional(),
      highBalanceThreshold: z.coerce.number().min(0).max(100_000_000).optional(),
      allowOverpayment: z.coerce.boolean().optional(),
      autoRemindOverdue: z.coerce.boolean().optional(),
      reminderTemplate: z.string().trim().min(10).max(600).optional(),
      notifications: z
        .object({
          newPayment: z.coerce.boolean().optional(),
          overdueCustomer: z.coerce.boolean().optional(),
          highBalance: z.coerce.boolean().optional(),
        })
        .optional(),
    })
    .optional(),
});

export const profileUpdate = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.preprocess((v) => (v === '' ? null : v), email.nullable().optional()),
  phone: phone.optional(),
  address: optionalText(400),
});

export const preferencesUpdate = z.object({
  newUdhaar: z.coerce.boolean().optional(),
  paymentRecorded: z.coerce.boolean().optional(),
  reminders: z.coerce.boolean().optional(),
  statements: z.coerce.boolean().optional(),
});

export const passwordChange = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(72),
  newPassword: password,
});

export const auditQuery = z.object({ ...pagingQuery, action: z.string().max(40).optional() });
