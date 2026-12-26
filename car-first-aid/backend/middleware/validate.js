import { z } from 'zod';
import { AppError } from './errorMiddleware.js';

// Replaces req.body with the parsed value, so handlers only see known fields.
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new AppError(result.error.issues.map((i) => i.message).join('. '), 400));
  }
  req.body = result.data;
  next();
};

const text = (label, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

const email = text('Email', 254).toLowerCase().email('Please enter a valid email');

// bcrypt ignores everything after 72 bytes.
const newPassword = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Password is too long');

const existingPassword = z
  .string({ error: 'Password is required' })
  .min(1, 'Password is required')
  .max(200, 'Password is too long');

export const schemas = {
  login: z.object({ email, password: existingPassword }),
  register: z.object({
    name: text('Name', 50).refine((v) => v.length >= 2, 'Name must be at least 2 characters long'),
    email,
    password: newPassword,
    // The site is for adults only (India's DPDP Act treats anyone under 18 as a child).
    ageConfirmed: z.literal(true, { error: 'You must be 18 or older to create an account' })
  }),
  changePassword: z.object({ currentPassword: existingPassword, newPassword }),
  forgotPassword: z.object({ email }),
  resetPassword: z.object({
    token: z.string({ error: 'This link is not valid' }).min(1, 'This link is not valid').max(100, 'This link is not valid'),
    password: newPassword
  }),
  deleteAccount: z.object({ password: existingPassword }),
  diagnose: z.object({
    symptom: text('Symptom', 100),
    details: text('Details', 2000),
    carDetails: z.object(
      {
        make: text('Car make', 50),
        model: text('Car model', 50),
        year: z.coerce
          .string()
          .trim()
          .refine((v) => {
            const year = Number(v);
            return /^\d{4}$/.test(v) && year >= 1900 && year <= new Date().getFullYear() + 1;
          }, `Car year must be between 1900 and ${new Date().getFullYear() + 1}`)
      },
      { error: 'Car details are required' }
    )
  })
};
