import { z } from 'zod';

export const createTicketCategorySchema = z
  .object({
    name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(100),
    description: z.string().trim().max(500).optional().default(''),
    totalQuantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(1000000),
    registrationStartDate: z.coerce.date(),
    registrationEndDate: z.coerce.date(),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.registrationEndDate >= data.registrationStartDate, {
    message: 'Registration end date must be on or after the start date',
    path: ['registrationEndDate'],
  });

export const updateTicketCategorySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  totalQuantity: z.coerce.number().int().min(1).max(1000000).optional(),
  registrationStartDate: z.coerce.date().optional(),
  registrationEndDate: z.coerce.date().optional(),
  isActive: z.boolean().optional(),
});
