import { Request, Response } from 'express';
import { Event } from '../models/Event.model';
import { TicketCategory } from '../models/TicketCategory.model';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

async function ensureOwnedEvent(eventId: string, organizationId: string) {
  const event = await Event.findOne({ _id: eventId, organizationId }).lean();
  if (!event) {
    throw ApiError.notFound('Event not found or access denied');
  }
  return event;
}

export const listTicketCategories = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  await ensureOwnedEvent(eventId, organizationId);

  const tickets = await TicketCategory.find({
    eventId,
    organizationId,
  })
    .sort({ createdAt: 1 })
    .lean();

  sendSuccess(res, 200, 'Ticket categories fetched', tickets);
});

export const createTicketCategory = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  await ensureOwnedEvent(eventId, organizationId);

  const ticket = await TicketCategory.create({
    ...req.body,
    eventId,
    organizationId,
  });

  sendSuccess(res, 201, 'Ticket category created', ticket);
});

export const updateTicketCategory = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  const ticketId = String(req.params.ticketId);
  await ensureOwnedEvent(eventId, organizationId);

  const existing = await TicketCategory.findOne({
    _id: ticketId,
    eventId,
    organizationId,
  });

  if (!existing) {
    throw ApiError.notFound('Ticket category not found');
  }

  if (
    req.body.totalQuantity !== undefined &&
    req.body.totalQuantity < existing.registeredCount
  ) {
    throw ApiError.badRequest(
      `Total quantity cannot be less than already registered count (${existing.registeredCount})`
    );
  }

  const nextStart = req.body.registrationStartDate ?? existing.registrationStartDate;
  const nextEnd = req.body.registrationEndDate ?? existing.registrationEndDate;
  if (new Date(nextEnd) < new Date(nextStart)) {
    throw ApiError.badRequest('Registration end date must be on or after the start date');
  }

  Object.assign(existing, req.body);
  await existing.save();

  sendSuccess(res, 200, 'Ticket category updated', existing);
});

export const deleteTicketCategory = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  const ticketId = String(req.params.ticketId);
  await ensureOwnedEvent(eventId, organizationId);

  const existing = await TicketCategory.findOne({
    _id: ticketId,
    eventId,
    organizationId,
  });

  if (!existing) {
    throw ApiError.notFound('Ticket category not found');
  }

  if (existing.registeredCount > 0) {
    throw ApiError.badRequest(
      'Cannot delete a ticket category that already has confirmed registrations. Deactivate it instead.'
    );
  }

  await TicketCategory.deleteOne({ _id: existing._id, organizationId });
  sendSuccess(res, 200, 'Ticket category deleted', null);
});
