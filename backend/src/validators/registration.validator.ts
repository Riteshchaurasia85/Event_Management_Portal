import { z } from 'zod';

export const submitRegistrationSchema = z.object({
  ticketCategoryId: z.string().min(1, 'Please select a ticket category'),
  answers: z.record(z.unknown()),
});

export const reportEventSchema = z.object({
  reporterEmail: z.string().trim().email('Valid email address is required'),
  reason: z.string().trim().min(3, 'Reason is required').max(120),
  details: z.string().trim().min(10, 'Please provide details (min 10 chars)').max(1000),
});
