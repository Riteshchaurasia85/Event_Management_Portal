import { Request, Response } from 'express';
import {
  EVENT_PUBLICATION_STATUS,
  EVENT_REGISTRATION_STATUS,
  ORGANIZATION_STATUS,
  REGISTRATION_STATUS,
  REPORT_STATUS,
} from '../constants/enums';
import { AuditLog } from '../models/AuditLog.model';
import { Event } from '../models/Event.model';
import { EventReport } from '../models/EventReport.model';
import { Organization } from '../models/Organization.model';
import { Registration } from '../models/Registration.model';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getAdminDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  const [
    totalOrganizations,
    activeOrganizations,
    totalEvents,
    publishedEvents,
    totalRegistrations,
    pendingReports,
    recentOrganizations,
    recentEvents,
  ] = await Promise.all([
    Organization.countDocuments(),
    Organization.countDocuments({ status: ORGANIZATION_STATUS.ACTIVE }),
    Event.countDocuments(),
    Event.countDocuments({ publicationStatus: EVENT_PUBLICATION_STATUS.PUBLISHED }),
    Registration.countDocuments({ status: REGISTRATION_STATUS.CONFIRMED }),
    EventReport.countDocuments({ status: REPORT_STATUS.PENDING }),
    Organization.find().sort({ createdAt: -1 }).limit(5).lean(),
    Event.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('organizationId', 'name slug')
      .lean(),
  ]);

  sendSuccess(res, 200, 'Platform admin statistics loaded', {
    summary: {
      totalOrganizations,
      activeOrganizations,
      suspendedOrganizations: totalOrganizations - activeOrganizations,
      totalEvents,
      publishedEvents,
      totalRegistrations,
      pendingReports,
    },
    recentOrganizations,
    recentEvents,
  });
});

export const listAdminOrganizations = asyncHandler(async (req: Request, res: Response) => {
  const { search, status } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (search?.trim()) {
    filter.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { email: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const organizations = await Organization.find(filter).sort({ createdAt: -1 }).lean();

  const eventCounts = await Event.aggregate([
    { $group: { _id: '$organizationId', eventCount: { $sum: 1 }, totalRegistrations: { $sum: '$totalRegistrations' } } },
  ]);
  const countsMap = new Map(eventCounts.map((c) => [c._id.toString(), c]));

  const enriched = organizations.map((org) => ({
    ...org,
    eventCount: countsMap.get(org._id.toString())?.eventCount || 0,
    totalRegistrations: countsMap.get(org._id.toString())?.totalRegistrations || 0,
  }));

  sendSuccess(res, 200, 'Organizations listed', enriched);
});

export const updateOrganizationStatus = asyncHandler(async (req: Request, res: Response) => {
  const org = await Organization.findByIdAndUpdate(
    req.params.organizationId,
    { $set: { status: req.body.status } },
    { new: true }
  ).lean();

  if (!org) {
    throw ApiError.notFound('Organization not found');
  }

  await AuditLog.create({
    actorUserId: req.user!.userId,
    actorRole: req.user!.role,
    action: `ORGANIZATION_${req.body.status.toUpperCase()}`,
    targetType: 'Organization',
    targetId: org._id.toString(),
    metadata: { name: org.name, status: org.status },
  });

  sendSuccess(res, 200, `Organization status updated to ${org.status}`, org);
});

export const listAdminEvents = asyncHandler(async (req: Request, res: Response) => {
  const { search, status } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};

  if (status && status !== 'all') {
    filter.publicationStatus = status;
  }
  if (search?.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: 'i' } },
      { slug: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const events = await Event.find(filter)
    .sort({ createdAt: -1 })
    .populate('organizationId', 'name email status')
    .lean();

  sendSuccess(res, 200, 'Platform events listed', events);
});

export const takedownOrRestoreEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  if (req.body.action === 'takedown') {
    event.publicationStatus = EVENT_PUBLICATION_STATUS.TAKEN_DOWN;
    event.registrationStatus = EVENT_REGISTRATION_STATUS.CLOSED;
    event.takedownReason = req.body.reason || 'Policy violation reviewed by platform administration';
  } else {
    event.publicationStatus = EVENT_PUBLICATION_STATUS.UNPUBLISHED;
    event.takedownReason = undefined;
  }

  await event.save();

  await AuditLog.create({
    actorUserId: req.user!.userId,
    actorRole: req.user!.role,
    action: req.body.action === 'takedown' ? 'EVENT_TAKEN_DOWN' : 'EVENT_RESTORED',
    targetType: 'Event',
    targetId: event._id.toString(),
    metadata: { title: event.title, reason: req.body.reason },
  });

  sendSuccess(
    res,
    200,
    req.body.action === 'takedown' ? 'Event taken down' : 'Event restored to unpublished state',
    event
  );
});

export const listEventReports = asyncHandler(async (_req: Request, res: Response) => {
  const reports = await EventReport.find()
    .sort({ createdAt: -1 })
    .populate('eventId', 'title slug publicationStatus')
    .populate('organizationId', 'name email')
    .lean();

  sendSuccess(res, 200, 'Event reports listed', reports);
});

export const reviewEventReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await EventReport.findById(req.params.reportId);
  if (!report) {
    throw ApiError.notFound('Report not found');
  }

  report.status = req.body.status;
  report.adminNote = req.body.adminNote;
  report.reviewedBy = req.user!.userId as unknown as typeof report.reviewedBy;
  report.reviewedAt = new Date();
  await report.save();

  if (req.body.status === REPORT_STATUS.ACTION_TAKEN) {
    await Event.findByIdAndUpdate(report.eventId, {
      $set: {
        publicationStatus: EVENT_PUBLICATION_STATUS.TAKEN_DOWN,
        registrationStatus: EVENT_REGISTRATION_STATUS.CLOSED,
        takedownReason: req.body.adminNote || 'Removed following moderation report',
      },
    });
  }

  sendSuccess(res, 200, 'Report reviewed', report);
});
