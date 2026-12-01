import { z } from 'zod';

export const phoneOrEmpty = z.string().trim().refine((v) => v === '' || /^[6-9]\d{9}$/.test(v.replace(/\D/g, '').slice(-10)), 'Enter a valid 10-digit mobile number');

export const adminLoginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email or mobile number'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
});

export const customerLoginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your mobile number or email'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
});

export const customerFormSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.union([z.string().trim().email('Enter a valid email address'), z.literal('')]).optional(),
  address: z.string().trim().optional(),
  aadhaar: z.string().trim().optional(),
  creditLimit: z.preprocess((v) => (v === '' || v === undefined || v === null ? 10000 : v), z.coerce.number().min(0, 'Credit limit cannot be negative').optional()),
  paymentDueOption: z.enum(['7', '15', '30', 'custom']).default('15'),
  customDueDate: z.string().optional(),
  notes: z.string().trim().optional(),
  openingBalance: z.coerce.number().min(0, 'Cannot be negative').optional(),
}).superRefine((data, ctx) => {
  if (data.paymentDueOption === 'custom') {
    if (!data.customDueDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customDueDate'],
        message: 'Please select a due date',
      });
    } else {
      const parts = data.customDueDate.split('-').map(Number);
      if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customDueDate'],
          message: 'Enter a valid date',
        });
      } else {
        const selected = new Date(parts[0], parts[1] - 1, parts[2]);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (selected < today) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['customDueDate'],
            message: 'Due date cannot be earlier than today',
          });
        }
      }
    }
  }
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters')
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Password must include at least one letter and one number'),
  confirmPassword: z.string().min(1, 'Please confirm your new password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'New password and confirm password must match',
  path: ['confirmPassword'],
});

export const udhaarFormSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  amount: z.coerce.number().gt(0, 'Amount must be greater than zero'),
  date: z.string().optional(),
  dueDate: z.string().optional(),
  description: z.string().trim().min(2, 'Add a short description'),
  category: z.string().min(1, 'Choose a category'),
  notes: z.string().trim().optional(),
});

export const paymentFormSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  amount: z.coerce.number().gt(0, 'Amount must be greater than zero'),
  date: z.string().optional(),
  method: z.string().min(1, 'Choose a payment method'),
  notes: z.string().trim().optional(),
});
