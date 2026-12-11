import { z } from 'zod';
import { EVENT_MODES, EVENT_PUBLICATION_STATUS, EVENT_REGISTRATION_STATUS } from '../constants/enums';

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Event name must be at least 3 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.string().trim().min(2, 'Category is required').max(80),
  eventDate: z.coerce.date(),
  startTime: z.string().trim().min(1, 'Start time is required'),
  endTime: z.string().trim().min(1, 'End time is required'),
  mode: z.enum([EVENT_MODES.ONLINE, EVENT_MODES.OFFLINE, EVENT_MODES.HYBRID]),
  venue: z
    .object({
      venueName: z.string().trim().optional().default(''),
      address: z.string().trim().optional().default(''),
      city: z.string().trim().optional().default(''),
      state: z.string().trim().optional().default(''),
      country: z.string().trim().optional().default(''),
      meetingUrl: z.string().trim().optional().default(''),
    })
    .optional()
    .default({}),
  organizer: z.object({
    name: z.string().trim().min(2, 'Organizer name is required'),
    contactEmail: z.string().trim().email('Valid organizer email is required'),
    contactPhone: z.string().trim().min(7, 'Valid organizer phone is required'),
  }),
  media: z
    .object({
      bannerUrl: z.string().trim().optional().default(''),
      galleryUrls: z.array(z.string().trim()).optional().default([]),
      promoVideoUrl: z.string().trim().optional().default(''),
    })
    .optional()
    .default({ galleryUrls: [] }),
  maxRegistrations: z.coerce.number().int().min(0).optional().default(0),
  allowMultipleRegistrationsPerEmail: z.boolean().optional().default(false),
  publicationStatus: z
    .enum([EVENT_PUBLICATION_STATUS.DRAFT, EVENT_PUBLICATION_STATUS.PUBLISHED])
    .optional()
    .default(EVENT_PUBLICATION_STATUS.DRAFT),
});

export const updateEventSchema = createEventSchema.partial().extend({
  slug: z.string().trim().min(3).max(80).optional(),
  registrationStatus: z
    .enum([EVENT_REGISTRATION_STATUS.OPEN, EVENT_REGISTRATION_STATUS.CLOSED])
    .optional(),
});

export const updateEventStatusSchema = z.object({
  publicationStatus: z
    .enum([
      EVENT_PUBLICATION_STATUS.DRAFT,
      EVENT_PUBLICATION_STATUS.PUBLISHED,
      EVENT_PUBLICATION_STATUS.UNPUBLISHED,
      EVENT_PUBLICATION_STATUS.CANCELLED,
    ])
    .optional(),
  registrationStatus: z
    .enum([EVENT_REGISTRATION_STATUS.OPEN, EVENT_REGISTRATION_STATUS.CLOSED])
    .optional(),
});
