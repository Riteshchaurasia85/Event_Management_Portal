import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { EVENT_PUBLICATION_STATUS, REGISTRATION_STATUS } from '../constants/enums';
import { Event } from '../models/Event.model';
import { Notification } from '../models/Notification.model';
import { Organization } from '../models/Organization.model';
import { Registration } from '../models/Registration.model';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getOrganizationProfile = asyncHandler(async (req: Request, res: Response) => {
  const org = await Organization.findById(req.user!.organizationId).lean();
  if (!org) {
    throw ApiError.notFound('Organization not found');
  }
  sendSuccess(res, 200, 'Organization profile loaded', org);
});

export const updateOrganizationProfile = asyncHandler(async (req: Request, res: Response) => {
  const updated = await Organization.findByIdAndUpdate(
    req.user!.organizationId,
    { $set: req.body },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw ApiError.notFound('Organization not found');
  }
  sendSuccess(res, 200, 'Organization profile updated', updated);
});

export const getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
  const organizationId = new mongoose.Types.ObjectId(req.user!.organizationId);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalEvents,
    activeEvents,
    totalRegistrations,
    upcomingEvents,
    pastEvents,
    recentRegistrations,
    registrationTrend,
    topEvents,
  ] = await Promise.all([
    Event.countDocuments({ organizationId }),
    Event.countDocuments({
      organizationId,
      publicationStatus: EVENT_PUBLICATION_STATUS.PUBLISHED,
    }),
    Registration.countDocuments({
      organizationId,
      status: REGISTRATION_STATUS.CONFIRMED,
    }),
    Event.find({
      organizationId,
      eventDate: { $gte: now },
      publicationStatus: { $ne: EVENT_PUBLICATION_STATUS.CANCELLED },
    })
      .sort({ eventDate: 1 })
      .limit(5)
      .lean(),
    Event.find({
      organizationId,
      eventDate: { $lt: now },
    })
      .sort({ eventDate: -1 })
      .limit(5)
      .lean(),
    Registration.find({ organizationId })
      .sort({ registeredAt: -1 })
      .limit(8)
      .populate('eventId', 'title slug')
      .lean(),
    Registration.aggregate([
      {
        $match: {
          organizationId,
          registeredAt: { $gte: thirtyDaysAgo },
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
    Event.find({ organizationId })
      .sort({ totalRegistrations: -1 })
      .limit(5)
      .select('title slug totalRegistrations maxRegistrations publicationStatus eventDate')
      .lean(),
  ]);

  sendSuccess(res, 200, 'Organization dashboard statistics loaded', {
    summary: {
      totalEvents,
      activeEvents,
      totalRegistrations,
      upcomingCount: upcomingEvents.length,
      pastCount: pastEvents.length,
    },
    upcomingEvents,
    pastEvents,
    recentRegistrations,
    registrationTrend,
    topEvents,
  });
});

export const getNotifications = asyncHandler(async (req: Request, res: Response) => {
  const notifications = await Notification.find({
    organizationId: req.user!.organizationId,
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  sendSuccess(res, 200, 'Notifications fetched', notifications);
});

export const markNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  await Notification.updateMany(
    { organizationId: req.user!.organizationId, isRead: false },
    { $set: { isRead: true } }
  );
  sendSuccess(res, 200, 'Notifications marked as read', null);
});
