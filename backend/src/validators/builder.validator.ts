import { z } from 'zod';
import { FORM_FIELD_TYPES, LANDING_TEMPLATES, SECTION_TYPES } from '../constants/enums';

export const pageSectionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(SECTION_TYPES),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(400).optional().default(''),
  visible: z.boolean().default(true),
  order: z.number().int().min(0),
  content: z.record(z.unknown()).default({}),
});

export const updateEventPageSchema = z.object({
  templateId: z.enum([
    LANDING_TEMPLATES.MODERN_SUMMIT,
    LANDING_TEMPLATES.TECH_FEST,
    LANDING_TEMPLATES.MINIMAL_WORKSHOP,
  ]),
  theme: z.object({
    primaryColor: z.string().trim().min(4).max(30),
    accentColor: z.string().trim().min(4).max(30),
    backgroundColor: z.string().trim().min(4).max(30),
    surfaceColor: z.string().trim().min(4).max(30),
    textColor: z.string().trim().min(4).max(30),
    fontFamily: z.string().trim().min(2).max(80),
  }),
  sections: z.array(pageSectionSchema),
});

export const formFieldSchema = z.object({
  id: z.string().min(1),
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_]+$/, 'Field key must be alphanumeric with underscores'),
  label: z.string().trim().min(1).max(120),
  type: z.enum(FORM_FIELD_TYPES),
  placeholder: z.string().trim().max(200).optional().default(''),
  required: z.boolean().default(false),
  order: z.number().int().min(0),
  options: z.array(z.string().trim().min(1)).optional().default([]),
  validation: z
    .object({
      minLength: z.coerce.number().int().min(0).optional(),
      maxLength: z.coerce.number().int().min(1).optional(),
      min: z.coerce.number().optional(),
      max: z.coerce.number().optional(),
    })
    .optional(),
});

export const updateRegistrationFormSchema = z.object({
  fields: z.array(formFieldSchema).min(1, 'At least one form field is required'),
});
