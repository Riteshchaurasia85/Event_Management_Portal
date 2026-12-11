import { Router } from 'express';
import { USER_ROLES } from '../constants/enums';
import * as builderController from '../controllers/builder.controller';
import * as eventController from '../controllers/event.controller';
import * as participantController from '../controllers/participant.controller';
import * as ticketController from '../controllers/ticket.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { uploadImage } from '../middleware/upload';
import { validateBody } from '../middleware/validate';
import {
  updateEventPageSchema,
  updateRegistrationFormSchema,
} from '../validators/builder.validator';
import {
  createEventSchema,
  updateEventSchema,
  updateEventStatusSchema,
} from '../validators/event.validator';
import {
  createTicketCategorySchema,
  updateTicketCategorySchema,
} from '../validators/ticket.validator';

const router = Router();

router.use(authenticate, authorizeRoles(USER_ROLES.ORGANIZATION));

router.post('/upload-media', uploadImage.single('file'), eventController.uploadEventMedia);

/**
 * @openapi
 * /events:
 *   get:
 *     summary: List events owned by the authenticated organization
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *   post:
 *     summary: Create a new event (draft or published)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 */
router.get('/', eventController.listOrganizationEvents);
router.post('/', validateBody(createEventSchema), eventController.createEvent);
router.get('/:eventId', eventController.getOrganizationEventById);
router.patch('/:eventId', validateBody(updateEventSchema), eventController.updateEvent);
router.patch('/:eventId/status', validateBody(updateEventStatusSchema), eventController.updateEventStatus);
router.delete('/:eventId', eventController.deleteEvent);

// Landing Page Builder
router.get('/:eventId/page', builderController.getEventPage);
router.put('/:eventId/page', validateBody(updateEventPageSchema), builderController.updateEventPage);

// Dynamic Form Builder
router.get('/:eventId/form', builderController.getRegistrationForm);
router.put('/:eventId/form', validateBody(updateRegistrationFormSchema), builderController.updateRegistrationForm);

// Ticket Categories
router.get('/:eventId/tickets', ticketController.listTicketCategories);
router.post('/:eventId/tickets', validateBody(createTicketCategorySchema), ticketController.createTicketCategory);
router.patch('/:eventId/tickets/:ticketId', validateBody(updateTicketCategorySchema), ticketController.updateTicketCategory);
router.delete('/:eventId/tickets/:ticketId', ticketController.deleteTicketCategory);

// Participants, CSV Export & Per-Event Analytics
router.get('/:eventId/participants', participantController.listEventParticipants);
router.get('/:eventId/participants/export', participantController.exportParticipantsCsv);
router.get('/:eventId/analytics', participantController.getEventAnalytics);

export default router;
