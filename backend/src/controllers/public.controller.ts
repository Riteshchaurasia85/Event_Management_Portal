import { Request, Response } from 'express';
import {
  EVENT_PUBLICATION_STATUS,
  ORGANIZATION_STATUS,
} from '../constants/enums';
import { Event } from '../models/Event.model';
import { EventPage } from '../models/EventPage.model';
import { EventReport } from '../models/EventReport.model';
import { Organization } from '../models/Organization.model';
import { Registration } from '../models/Registration.model';
import { RegistrationForm } from '../models/RegistrationForm.model';
import { TicketCategory } from '../models/TicketCategory.model';
import { registerParticipantForEvent } from '../services/registration.service';
import { uploadMediaFile } from '../services/storage.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const listPublicEvents = asyncHandler(async (req: Request, res: Response) => {
  const { search, category, mode } = req.query as Record<string, string>;

  const activeOrgs = await Organization.find({ status: ORGANIZATION_STATUS.ACTIVE })
    .select('_id name slug logoUrl')
    .lean();
  const activeOrgIds = activeOrgs.map((o) => o._id);
  const orgMap = new Map(activeOrgs.map((o) => [o._id.toString(), o]));

  const filter: Record<string, unknown> = {
    organizationId: { $in: activeOrgIds },
    publicationStatus: EVENT_PUBLICATION_STATUS.PUBLISHED,
  };

  if (category && category !== 'all') {
    filter.category = { $regex: `^${category}$`, $options: 'i' };
  }
  if (mode && mode !== 'all') {
    filter.mode = mode;
  }
  if (search?.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: 'i' } },
      { description: { $regex: search.trim(), $options: 'i' } },
      { category: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const events = await Event.find(filter)
    .sort({ eventDate: 1 })
    .limit(24)
    .select('-organizer.contactPhone')
    .lean();

  const enriched = events.map((ev) => ({
    ...ev,
    organization: orgMap.get(ev.organizationId.toString()) || null,
  }));

  sendSuccess(res, 200, 'Public events loaded', enriched);
});

export const getPublicEventBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug).toLowerCase().trim();
  const event = await Event.findOne({ slug }).lean();

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const organization = await Organization.findById(event.organizationId)
    .select('name slug description logoUrl status')
    .lean();

  if (!organization || organization.status !== ORGANIZATION_STATUS.ACTIVE) {
    throw ApiError.notFound('Event is currently unavailable');
  }

  // Allow owner preview if ?preview=true and authenticated organization owns the event
  const isOwnerPreview =
    req.query.preview === 'true' &&
    req.user?.organizationId &&
    req.user.organizationId === event.organizationId.toString();

  if (event.publicationStatus !== EVENT_PUBLICATION_STATUS.PUBLISHED && !isOwnerPreview) {
    throw ApiError.notFound('This event is not publicly published');
  }

  const [pageConfig, formConfig, ticketCategories] = await Promise.all([
    EventPage.findOne({ eventId: event._id }).lean(),
    RegistrationForm.findOne({ eventId: event._id }).lean(),
    TicketCategory.find({ eventId: event._id, isActive: true }).sort({ createdAt: 1 }).lean(),
  ]);

  const now = new Date();
  const ticketsWithAvailability = ticketCategories.map((ticket) => {
    const remaining = Math.max(0, ticket.totalQuantity - ticket.registeredCount);
    const inWindow =
      now >= new Date(ticket.registrationStartDate) &&
      now <= new Date(ticket.registrationEndDate);
    return {
      id: ticket._id.toString(),
      name: ticket.name,
      description: ticket.description,
      totalQuantity: ticket.totalQuantity,
      registeredCount: ticket.registeredCount,
      remainingSeats: remaining,
      registrationStartDate: ticket.registrationStartDate,
      registrationEndDate: ticket.registrationEndDate,
      isAvailable: remaining > 0 && inWindow && event.registrationStatus === 'open',
      statusLabel:
        remaining === 0
          ? 'Sold Out'
          : now < new Date(ticket.registrationStartDate)
          ? 'Opens Soon'
          : now > new Date(ticket.registrationEndDate)
          ? 'Window Closed'
          : `${remaining} seats left`,
    };
  });

  sendSuccess(res, 200, 'Public event data loaded', {
    event,
    organization,
    pageConfig,
    formConfig,
    tickets: ticketsWithAvailability,
    isPreview: Boolean(isOwnerPreview),
  });
});

export const submitPublicRegistration = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerParticipantForEvent({
    slug: String(req.params.slug),
    ticketCategoryId: req.body.ticketCategoryId,
    answers: req.body.answers,
  });

  sendSuccess(res, 201, 'Registration confirmed! Your free digital pass is ready.', result);
});

export const getPublicTicketByCode = asyncHandler(async (req: Request, res: Response) => {
  const registrationCode = String(req.params.registrationCode).toUpperCase().trim();
  const registration = await Registration.findOne({ registrationCode }).lean();

  if (!registration) {
    throw ApiError.notFound('Registration ticket not found');
  }

  const [event, organization] = await Promise.all([
    Event.findById(registration.eventId)
      .select('title slug eventDate startTime endTime mode venue media')
      .lean(),
    Organization.findById(registration.organizationId).select('name slug logoUrl').lean(),
  ]);

  sendSuccess(res, 200, 'Ticket retrieved', {
    registration,
    event,
    organization,
  });
});

export const uploadPublicFormAttachment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('Please attach a valid file');
  }
  const uploaded = await uploadMediaFile(req.file, 'eventflow/participant-attachments');
  sendSuccess(res, 200, 'Attachment uploaded', uploaded);
});

export const reportPublicEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await Event.findOne({ slug: String(req.params.slug).toLowerCase().trim() }).lean();
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const report = await EventReport.create({
    eventId: event._id,
    organizationId: event.organizationId,
    reporterEmail: req.body.reporterEmail,
    reason: req.body.reason,
    details: req.body.details,
  });

  sendSuccess(res, 201, 'Report submitted for administrator review', {
    reportId: report._id.toString(),
  });
});
