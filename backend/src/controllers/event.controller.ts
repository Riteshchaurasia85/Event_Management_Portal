import { Request, Response } from 'express';
import {
  DEFAULT_FORM_FIELDS,
  TEMPLATE_THEMES,
  createDefaultEventSections,
} from '../constants/defaults';
import {
  EVENT_PUBLICATION_STATUS,
  EVENT_REGISTRATION_STATUS,
  LANDING_TEMPLATES,
} from '../constants/enums';
import { Event } from '../models/Event.model';
import { EventPage } from '../models/EventPage.model';
import { Registration } from '../models/Registration.model';
import { RegistrationForm } from '../models/RegistrationForm.model';
import { TicketCategory } from '../models/TicketCategory.model';
import { uploadMediaFile } from '../services/storage.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { toSlug } from '../utils/slugify';

async function generateUniqueEventSlug(title: string, excludeId?: string): Promise<string> {
  const base = toSlug(title);
  let candidate = base;
  let counter = 1;
  while (true) {
    const existing = await Event.findOne({ slug: candidate }).select('_id').lean();
    if (!existing || (excludeId && existing._id.toString() === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter++}`;
  }
}

export const createEvent = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const slug = await generateUniqueEventSlug(req.body.title);

  const isPublishing = req.body.publicationStatus === EVENT_PUBLICATION_STATUS.PUBLISHED;
  const event = await Event.create({
    ...req.body,
    organizationId,
    slug,
    publishedAt: isPublishing ? new Date() : undefined,
  });

  await Promise.all([
    EventPage.create({
      eventId: event._id,
      organizationId,
      templateId: LANDING_TEMPLATES.MODERN_SUMMIT,
      theme: TEMPLATE_THEMES[LANDING_TEMPLATES.MODERN_SUMMIT],
      sections: createDefaultEventSections(event),
    }),
    RegistrationForm.create({
      eventId: event._id,
      organizationId,
      fields: DEFAULT_FORM_FIELDS,
    }),
  ]);

  sendSuccess(res, 201, 'Event created successfully', event);
});

export const listOrganizationEvents = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const { status, search, page = '1', limit = '20' } = req.query as Record<string, string>;

  const filter: Record<string, unknown> = { organizationId };
  if (status && status !== 'all') {
    filter.publicationStatus = status;
  }
  if (search?.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: 'i' } },
      { category: { $regex: search.trim(), $options: 'i' } },
      { slug: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [events, total] = await Promise.all([
    Event.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Event.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Events retrieved', events, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

export const getOrganizationEventById = asyncHandler(async (req: Request, res: Response) => {
  const event = await Event.findOne({
    _id: req.params.eventId,
    organizationId: req.user!.organizationId,
  }).lean();

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const [tickets, pageConfig, formConfig] = await Promise.all([
    TicketCategory.find({ eventId: event._id, organizationId: req.user!.organizationId })
      .sort({ createdAt: 1 })
      .lean(),
    EventPage.findOne({ eventId: event._id, organizationId: req.user!.organizationId }).lean(),
    RegistrationForm.findOne({ eventId: event._id, organizationId: req.user!.organizationId }).lean(),
  ]);

  sendSuccess(res, 200, 'Event details loaded', {
    event,
    tickets,
    pageConfig,
    formConfig,
  });
});

export const updateEvent = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const existing = await Event.findOne({ _id: req.params.eventId, organizationId });
  if (!existing) {
    throw ApiError.notFound('Event not found');
  }

  if (existing.publicationStatus === EVENT_PUBLICATION_STATUS.TAKEN_DOWN) {
    throw ApiError.forbidden('This event was taken down by an administrator and cannot be modified');
  }

  const updates = { ...req.body };
  if (updates.slug) {
    updates.slug = await generateUniqueEventSlug(updates.slug, existing._id.toString());
  }

  const updated = await Event.findOneAndUpdate(
    { _id: existing._id, organizationId },
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  sendSuccess(res, 200, 'Event updated successfully', updated);
});

export const updateEventStatus = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const event = await Event.findOne({ _id: req.params.eventId, organizationId });
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  if (event.publicationStatus === EVENT_PUBLICATION_STATUS.TAKEN_DOWN) {
    throw ApiError.forbidden('This event was taken down by platform administration');
  }

  const { publicationStatus, registrationStatus } = req.body;

  if (publicationStatus === EVENT_PUBLICATION_STATUS.PUBLISHED) {
    const ticketCount = await TicketCategory.countDocuments({
      eventId: event._id,
      organizationId,
      isActive: true,
    });
    if (ticketCount === 0) {
      throw ApiError.badRequest(
        'Create at least one active free ticket category before publishing this event'
      );
    }
    if (!event.title || !event.description || !event.eventDate) {
      throw ApiError.badRequest('Complete required event details before publishing');
    }
    event.publishedAt = event.publishedAt || new Date();
  }

  if (publicationStatus) {
    event.publicationStatus = publicationStatus;
    if (publicationStatus === EVENT_PUBLICATION_STATUS.CANCELLED) {
      event.registrationStatus = EVENT_REGISTRATION_STATUS.CLOSED;
    }
  }

  if (registrationStatus) {
    if (
      registrationStatus === EVENT_REGISTRATION_STATUS.OPEN &&
      event.publicationStatus === EVENT_PUBLICATION_STATUS.CANCELLED
    ) {
      throw ApiError.badRequest('Cannot reopen registrations on a cancelled event');
    }
    event.registrationStatus = registrationStatus;
  }

  await event.save();
  sendSuccess(res, 200, 'Event status updated', event);
});

export const deleteEvent = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const event = await Event.findOne({ _id: req.params.eventId, organizationId });
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  await Promise.all([
    Event.deleteOne({ _id: event._id, organizationId }),
    EventPage.deleteOne({ eventId: event._id, organizationId }),
    RegistrationForm.deleteOne({ eventId: event._id, organizationId }),
    TicketCategory.deleteMany({ eventId: event._id, organizationId }),
    Registration.deleteMany({ eventId: event._id, organizationId }),
  ]);

  sendSuccess(res, 200, 'Event and associated resources deleted successfully', null);
});

export const uploadEventMedia = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('Please attach an image file');
  }

  const uploaded = await uploadMediaFile(req.file, `eventflow/${req.user!.organizationId}`);
  sendSuccess(res, 200, 'Media uploaded successfully', uploaded);
});
