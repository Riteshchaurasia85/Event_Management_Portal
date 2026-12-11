import { Request, Response } from 'express';
import { Event } from '../models/Event.model';
import { EventPage } from '../models/EventPage.model';
import { RegistrationForm } from '../models/RegistrationForm.model';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

async function ensureEventOwned(eventId: string, organizationId: string) {
  const event = await Event.findOne({ _id: eventId, organizationId }).lean();
  if (!event) {
    throw ApiError.notFound('Event not found or access denied');
  }
  return event;
}

export const getEventPage = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  await ensureEventOwned(eventId, organizationId);

  const page = await EventPage.findOne({
    eventId,
    organizationId,
  }).lean();

  if (!page) {
    throw ApiError.notFound('Landing page configuration not found');
  }
  sendSuccess(res, 200, 'Landing page configuration fetched', page);
});

export const updateEventPage = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  await ensureEventOwned(eventId, organizationId);

  const normalizedSections = req.body.sections.map((section: Record<string, unknown>, idx: number) => ({
    ...section,
    order: idx,
  }));

  const updated = await EventPage.findOneAndUpdate(
    { eventId, organizationId },
    {
      $set: {
        templateId: req.body.templateId,
        theme: req.body.theme,
        sections: normalizedSections,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  sendSuccess(res, 200, 'Landing page configuration saved', updated);
});

export const getRegistrationForm = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  await ensureEventOwned(eventId, organizationId);

  const form = await RegistrationForm.findOne({
    eventId,
    organizationId,
  }).lean();

  if (!form) {
    throw ApiError.notFound('Registration form configuration not found');
  }
  sendSuccess(res, 200, 'Registration form configuration fetched', form);
});

export const updateRegistrationForm = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const eventId = String(req.params.eventId);
  await ensureEventOwned(eventId, organizationId);

  const normalizedFields = req.body.fields.map((field: Record<string, unknown>, idx: number) => ({
    ...field,
    order: idx,
  }));

  const updated = await RegistrationForm.findOneAndUpdate(
    { eventId, organizationId },
    { $set: { fields: normalizedFields } },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  sendSuccess(res, 200, 'Registration form configuration saved', updated);
});
