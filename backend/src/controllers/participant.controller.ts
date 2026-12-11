import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { REGISTRATION_STATUS } from '../constants/enums';
import { Event } from '../models/Event.model';
import { Registration } from '../models/Registration.model';
import { TicketCategory } from '../models/TicketCategory.model';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

function escapeCsvCell(value: unknown): string {
  const str = value === undefined || value === null ? '' : String(value);
  // Neutralize spreadsheet formula injection while preserving readability
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function buildParticipantFilter(
  organizationId: string,
  eventId: string | undefined,
  queryParams: Record<string, string>
) {
  const filter: Record<string, unknown> = { organizationId };
  if (eventId) {
    filter.eventId = eventId;
  }

  if (queryParams.ticketCategoryId && queryParams.ticketCategoryId !== 'all') {
    filter.ticketCategoryId = queryParams.ticketCategoryId;
  }

  if (queryParams.status && queryParams.status !== 'all') {
    filter.status = queryParams.status;
  }

  if (queryParams.search?.trim()) {
    const q = queryParams.search.trim();
    filter.$or = [
      { participantName: { $regex: q, $options: 'i' } },
      { participantEmail: { $regex: q, $options: 'i' } },
      { participantPhone: { $regex: q, $options: 'i' } },
      { registrationCode: { $regex: q, $options: 'i' } },
    ];
  }

  if (queryParams.startDate || queryParams.endDate) {
    const dateRange: Record<string, Date> = {};
    if (queryParams.startDate) {
      dateRange.$gte = new Date(queryParams.startDate);
    }
    if (queryParams.endDate) {
      const end = new Date(queryParams.endDate);
      end.setHours(23, 59, 59, 999);
      dateRange.$lte = end;
    }
    filter.registeredAt = dateRange;
  }

  return filter;
}

export const listEventParticipants = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const event = await Event.findOne({ _id: req.params.eventId, organizationId }).lean();
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const query = req.query as Record<string, string>;
  const filter = buildParticipantFilter(organizationId, event._id.toString(), query);
  const pageNum = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [participants, total] = await Promise.all([
    Registration.find(filter).sort({ registeredAt: -1 }).skip(skip).limit(limitNum).lean(),
    Registration.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Participants loaded', participants, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

export const listOrganizationParticipants = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const query = req.query as Record<string, string>;
  const eventId = query.eventId && query.eventId !== 'all' ? query.eventId : undefined;

  const filter = buildParticipantFilter(organizationId, eventId, query);
  const pageNum = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [participants, total] = await Promise.all([
    Registration.find(filter)
      .sort({ registeredAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('eventId', 'title slug eventDate')
      .lean(),
    Registration.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Organization participants loaded', participants, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

export const getParticipantDetails = asyncHandler(async (req: Request, res: Response) => {
  const registration = await Registration.findOne({
    _id: req.params.registrationId,
    organizationId: req.user!.organizationId,
  })
    .populate('eventId', 'title slug eventDate')
    .lean();

  if (!registration) {
    throw ApiError.notFound('Participant registration not found');
  }

  sendSuccess(res, 200, 'Participant details loaded', registration);
});

export const exportParticipantsCsv = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const event = await Event.findOne({ _id: req.params.eventId, organizationId }).lean();
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const filter = buildParticipantFilter(
    organizationId,
    event._id.toString(),
    req.query as Record<string, string>
  );

  const registrations = await Registration.find(filter).sort({ registeredAt: -1 }).lean();

  const dynamicKeys = new Set<string>();
  for (const reg of registrations) {
    if (reg.answers && typeof reg.answers === 'object') {
      Object.keys(reg.answers).forEach((k) => dynamicKeys.add(k));
    }
  }
  const extraColumns = Array.from(dynamicKeys);

  const headers = [
    'Registration ID',
    'Participant Name',
    'Email',
    'Phone',
    'Ticket Category',
    'Status',
    'Registered At',
    ...extraColumns,
  ];

  const rows = registrations.map((reg) => {
    const answers = (reg.answers || {}) as Record<string, unknown>;
    return [
      reg.registrationCode,
      reg.participantName,
      reg.participantEmail,
      reg.participantPhone,
      reg.ticketCategoryName,
      reg.status,
      new Date(reg.registeredAt).toISOString(),
      ...extraColumns.map((k) => {
        const val = answers[k];
        return Array.isArray(val) ? val.join('; ') : val;
      }),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${event.slug}-participants.csv"`
  );
  res.status(200).send(csvContent);
});

export const getEventAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = new mongoose.Types.ObjectId(req.user!.organizationId!);
  const event = await Event.findOne({
    _id: req.params.eventId,
    organizationId,
  }).lean();

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const [ticketCategories, registrationsOverTime] = await Promise.all([
    TicketCategory.find({ eventId: event._id, organizationId }).lean(),
    Registration.aggregate([
      {
        $match: {
          eventId: event._id,
          organizationId,
          status: REGISTRATION_STATUS.CONFIRMED,
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$registeredAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]),
  ]);

  const totalCategoryCapacity = ticketCategories.reduce((acc, t) => acc + t.totalQuantity, 0);
  const totalCategoryRegistered = ticketCategories.reduce((acc, t) => acc + t.registeredCount, 0);

  const effectiveCapacity =
    event.maxRegistrations > 0
      ? Math.min(event.maxRegistrations, totalCategoryCapacity || event.maxRegistrations)
      : totalCategoryCapacity;

  const remainingSeats = Math.max(0, effectiveCapacity - totalCategoryRegistered);

  sendSuccess(res, 200, 'Event analytics loaded', {
    totalRegistrations: event.totalRegistrations,
    totalCapacity: effectiveCapacity,
    remainingSeats,
    ticketBreakdown: ticketCategories.map((t) => ({
      id: t._id.toString(),
      name: t.name,
      totalQuantity: t.totalQuantity,
      registeredCount: t.registeredCount,
      remainingSeats: Math.max(0, t.totalQuantity - t.registeredCount),
    })),
    registrationsOverTime,
  });
});

export const cancelParticipantRegistration = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = req.user!.organizationId!;
  const reg = await Registration.findOne({
    _id: req.params.registrationId,
    organizationId,
  });

  if (!reg) {
    throw ApiError.notFound('Registration not found');
  }

  if (reg.status === REGISTRATION_STATUS.CANCELLED) {
    sendSuccess(res, 200, 'Registration is already cancelled', reg);
    return;
  }

  reg.status = REGISTRATION_STATUS.CANCELLED;
  await reg.save();

  await Promise.all([
    TicketCategory.findOneAndUpdate(
      { _id: reg.ticketCategoryId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    ),
    Event.findOneAndUpdate(
      { _id: reg.eventId, totalRegistrations: { $gt: 0 } },
      { $inc: { totalRegistrations: -1 } }
    ),
  ]);

  sendSuccess(res, 200, 'Registration cancelled and seat released', reg);
});
