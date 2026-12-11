import { Router } from 'express';
import { USER_ROLES } from '../constants/enums';
import * as orgController from '../controllers/organization.controller';
import * as participantController from '../controllers/participant.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { updateOrganizationSchema } from '../validators/auth.validator';

const router = Router();

router.use(authenticate, authorizeRoles(USER_ROLES.ORGANIZATION));

/**
 * @openapi
 * /organizations/profile:
 *   get:
 *     summary: Get authenticated organization profile
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 */
router.get('/profile', orgController.getOrganizationProfile);
router.patch('/profile', validateBody(updateOrganizationSchema), orgController.updateOrganizationProfile);

/**
 * @openapi
 * /organizations/dashboard:
 *   get:
 *     summary: Get organization dashboard KPIs and analytics
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 */
router.get('/dashboard', orgController.getDashboardStats);
router.get('/notifications', orgController.getNotifications);
router.patch('/notifications/read', orgController.markNotificationsRead);

router.get('/participants', participantController.listOrganizationParticipants);
router.get('/participants/:registrationId', participantController.getParticipantDetails);
router.patch('/participants/:registrationId/cancel', participantController.cancelParticipantRegistration);

export default router;
