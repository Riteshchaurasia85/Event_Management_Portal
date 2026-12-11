import { Router } from 'express';
import { USER_ROLES } from '../constants/enums';
import * as adminController from '../controllers/admin.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  reviewReportSchema,
  takedownEventSchema,
  updateOrganizationStatusSchema,
} from '../validators/admin.validator';

const router = Router();

router.use(authenticate, authorizeRoles(USER_ROLES.SUPER_ADMIN));

/**
 * @openapi
 * /admin/dashboard:
 *   get:
 *     summary: Platform-wide Super Admin metrics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/dashboard', adminController.getAdminDashboardStats);
router.get('/organizations', adminController.listAdminOrganizations);
router.patch(
  '/organizations/:organizationId/status',
  validateBody(updateOrganizationStatusSchema),
  adminController.updateOrganizationStatus
);
router.get('/events', adminController.listAdminEvents);
router.patch(
  '/events/:eventId/moderation',
  validateBody(takedownEventSchema),
  adminController.takedownOrRestoreEvent
);
router.get('/reports', adminController.listEventReports);
router.patch(
  '/reports/:reportId',
  validateBody(reviewReportSchema),
  adminController.reviewEventReport
);

export default router;
