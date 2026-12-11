import { z } from 'zod';
import { ORGANIZATION_STATUS, REPORT_STATUS } from '../constants/enums';

export const updateOrganizationStatusSchema = z.object({
  status: z.enum([ORGANIZATION_STATUS.ACTIVE, ORGANIZATION_STATUS.SUSPENDED]),
});

export const takedownEventSchema = z.object({
  action: z.enum(['takedown', 'restore']),
  reason: z.string().trim().max(500).optional(),
});

export const reviewReportSchema = z.object({
  status: z.enum([
    REPORT_STATUS.REVIEWED,
    REPORT_STATUS.DISMISSED,
    REPORT_STATUS.ACTION_TAKEN,
  ]),
  adminNote: z.string().trim().max(500).optional(),
});
