import { z } from 'zod';

export const registerOrganizationSchema = z.object({
  organizationName: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address'),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters').max(30),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10, 'Verification token is required'),
});

export const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  website: z.string().trim().url('Invalid website URL').or(z.literal('')).optional(),
  logoUrl: z.string().trim().optional(),
});
