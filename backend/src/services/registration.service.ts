import crypto from 'crypto';
import { env } from '../config/env';
import {
  EVENT_PUBLICATION_STATUS,
  EVENT_REGISTRATION_STATUS,
  ORGANIZATION_STATUS,
  REGISTRATION_STATUS,
} from '../constants/enums';
import { Event } from '../models/Event.model';
import { Notification } from '../models/Notification.model';
import { Organization } from '../models/Organization.model';
import { Registration } from '../models/Registration.model';
import { RegistrationForm } from '../models/RegistrationForm.model';
import { TicketCategory } from '../models/TicketCategory.model';
import { ApiError } from '../utils/apiError';
import { validateDynamicAnswers } from './dynamicFormValidation.service';
import { sendRegistrationConfirmationEmail } from './email.service';
import { generateTicketQrDataUrl } from './qrcode.service';

function extractParticipantSummary(answers: Record<string, unknown>) {
  const entries = Object.entries(answers);

  const findByKeyOrPattern = (exactKeys: string[], pattern: RegExp): string => {
    for (const k of exactKeys) {
      if (answers[k] && typeof answers[k] === 'string') return String(answers[k]).trim();
    }
    const found = entries.find(([key, val]) => pattern.test(key) && typeof val === 'string' && val.trim());
    return found ? String(found[1]).trim() : '';
  };

  const name = findByKeyOrPattern(['full_name', 'name', 'participant_name'], /name/i) || 'Participant';
  const email = findByKeyOrPattern(['email', 'email_address'], /email/i).toLowerCase();
  const phone = findByKeyOrPattern(['phone', 'phone_number', 'mobile'], /phone|mobile/i);

  return { name, email, phone };
}

function generateRegistrationCode(): string {
  return `REG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export async function registerParticipantForEvent(input: {
  slug: string;
  ticketCategoryId: string;
  answers: Record<string, unknown>;
}) {
  const event = await Event.findOne({ slug: input.slug.toLowerCase().trim() });
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const organization = await Organization.findById(event.organizationId).lean();
  if (!organization || organization.status !== ORGANIZATION_STATUS.ACTIVE) {
    throw ApiError.forbidden('This event is currently unavailable');
  }

  if (event.publicationStatus !== EVENT_PUBLICATION_STATUS.PUBLISHED) {
    throw ApiError.badRequest('Registrations are only accepted for published events');
  }

  if (event.registrationStatus !== EVENT_REGISTRATION_STATUS.OPEN) {
    throw ApiError.badRequest('Registrations for this event are currently closed');
  }

  const formConfig = await RegistrationForm.findOne({ eventId: event._id }).lean();
  const fields = formConfig?.fields || [];

  const validation = validateDynamicAnswers(fields, input.answers);
  if (!validation.valid) {
    throw ApiError.badRequest('Please fix the highlighted registration form errors', validation.errors);
  }

  const summary = extractParticipantSummary(validation.sanitizedAnswers);
  if (!summary.email) {
    throw ApiError.badRequest('An email address is required to issue your registration ticket');
  }

  if (!event.allowMultipleRegistrationsPerEmail) {
    const existingRegistration = await Registration.findOne({
      eventId: event._id,
      participantEmail: summary.email,
      status: REGISTRATION_STATUS.CONFIRMED,
    }).lean();

    if (existingRegistration) {
      throw ApiError.conflict(
        `You are already registered for this event with ${summary.email} (ID: ${existingRegistration.registrationCode})`
      );
    }
  }

  const now = new Date();

  // Check category existence first for clear user-friendly error messages before atomic reservation
  const categoryPreview = await TicketCategory.findOne({
    _id: input.ticketCategoryId,
    eventId: event._id,
  }).lean();

  if (!categoryPreview) {
    throw ApiError.notFound('Selected ticket category does not exist for this event');
  }
  if (!categoryPreview.isActive) {
    throw ApiError.badRequest('Selected ticket category is no longer active');
  }
  if (now < new Date(categoryPreview.registrationStartDate)) {
    throw ApiError.badRequest('Registration window for this ticket category has not opened yet');
  }
  if (now > new Date(categoryPreview.registrationEndDate)) {
    throw ApiError.badRequest('Registration window for this ticket category has ended');
  }

  // Atomic conditional increment prevents overbooking under concurrent requests
  const reservedCategory = await TicketCategory.findOneAndUpdate(
    {
      _id: input.ticketCategoryId,
      eventId: event._id,
      isActive: true,
      registrationStartDate: { $lte: now },
      registrationEndDate: { $gte: now },
      $expr: { $lt: ['$registeredCount', '$totalQuantity'] },
    },
    { $inc: { registeredCount: 1 } },
    { new: true }
  );

  if (!reservedCategory) {
    throw ApiError.conflict('Selected ticket category is sold out or unavailable');
  }

  // Atomic event-level maxRegistrations guard
  const eventCapQuery =
    event.maxRegistrations > 0
      ? {
          _id: event._id,
          publicationStatus: EVENT_PUBLICATION_STATUS.PUBLISHED,
          registrationStatus: EVENT_REGISTRATION_STATUS.OPEN,
          $expr: { $lt: ['$totalRegistrations', '$maxRegistrations'] },
        }
      : {
          _id: event._id,
          publicationStatus: EVENT_PUBLICATION_STATUS.PUBLISHED,
          registrationStatus: EVENT_REGISTRATION_STATUS.OPEN,
        };

  const updatedEvent = await Event.findOneAndUpdate(
    eventCapQuery,
    { $inc: { totalRegistrations: 1 } },
    { new: true }
  );

  if (!updatedEvent) {
    await TicketCategory.findByIdAndUpdate(reservedCategory._id, {
      $inc: { registeredCount: -1 },
    });
    throw ApiError.conflict('Maximum event registration capacity has been reached');
  }

  const registrationCode = generateRegistrationCode();
  const qrCodeDataUrl = await generateTicketQrDataUrl({
    registrationCode,
    eventId: event._id.toString(),
    eventSlug: event.slug,
    participantEmail: summary.email,
  });

  let registration;
  try {
    registration = await Registration.create({
      registrationCode,
      eventId: event._id,
      organizationId: event.organizationId,
      ticketCategoryId: reservedCategory._id,
      ticketCategoryName: reservedCategory.name,
      participantName: summary.name,
      participantEmail: summary.email,
      participantPhone: summary.phone,
      answers: validation.sanitizedAnswers,
      qrCodeDataUrl,
      status: REGISTRATION_STATUS.CONFIRMED,
      emailStatus: 'pending_config',
      registeredAt: now,
    });
  } catch (err) {
    await TicketCategory.findByIdAndUpdate(reservedCategory._id, {
      $inc: { registeredCount: -1 },
    });
    await Event.findByIdAndUpdate(event._id, {
      $inc: { totalRegistrations: -1 },
    });
    throw err;
  }

  // Auto-close event registration if event-level cap is now reached
  if (
    updatedEvent.maxRegistrations > 0 &&
    updatedEvent.totalRegistrations >= updatedEvent.maxRegistrations
  ) {
    await Event.findByIdAndUpdate(event._id, {
      registrationStatus: EVENT_REGISTRATION_STATUS.CLOSED,
    });
  }

  const venueSummary =
    event.mode === 'online'
      ? `Online (${event.venue?.meetingUrl || 'Link sent separately'})`
      : [event.venue?.venueName, event.venue?.city, event.venue?.country].filter(Boolean).join(', ') ||
        'Venue TBA';

  const ticketUrl = `${env.FRONTEND_URL}/event/${event.slug}/ticket/${registrationCode}`;
  const emailResult = await sendRegistrationConfirmationEmail({
    to: summary.email,
    participantName: summary.name,
    eventTitle: event.title,
    eventDate: new Date(event.eventDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    startTime: event.startTime,
    venueSummary,
    ticketCategoryName: reservedCategory.name,
    registrationCode,
    ticketUrl,
  });

  if (emailResult.status !== registration.emailStatus) {
    registration.emailStatus = emailResult.status;
    await registration.save();
  }

  await Notification.create({
    organizationId: event.organizationId,
    title: 'New Participant Registration',
    message: `${summary.name} registered for ${event.title} (${reservedCategory.name})`,
    type: 'registration',
  });

  return {
    registration: {
      id: registration._id.toString(),
      registrationCode: registration.registrationCode,
      eventId: event._id.toString(),
      eventTitle: event.title,
      eventSlug: event.slug,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,
      venue: event.venue,
      organizationName: organization.name,
      ticketCategoryName: registration.ticketCategoryName,
      participantName: registration.participantName,
      participantEmail: registration.participantEmail,
      participantPhone: registration.participantPhone,
      answers: registration.answers,
      qrCodeDataUrl: registration.qrCodeDataUrl,
      status: registration.status,
      emailStatus: registration.emailStatus,
      registeredAt: registration.registeredAt,
    },
  };
}
