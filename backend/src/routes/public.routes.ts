import { NextFunction, Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '../constants/enums';
import * as publicController from '../controllers/public.controller';
import { publicRegistrationLimiter } from '../middleware/rateLimiters';
import { uploadParticipantAttachment } from '../middleware/upload';
import { validateBody } from '../middleware/validate';
import {
  reportEventSchema,
  submitRegistrationSchema,
} from '../validators/registration.validator';

const router = Router();

// Optional auth parser for owner draft preview (?preview=true)
function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const token = bearer || (req.cookies?.accessToken as string | undefined);
  if (token) {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        sub: string;
        email: string;
        role: UserRole;
        organizationId?: string;
      };
      req.user = {
        userId: decoded.sub,
        email: decoded.email,
        role: decoded.role,
        organizationId: decoded.organizationId,
      };
    } catch {
      // Ignore invalid optional tokens on public endpoints
    }
  }
  next();
}

/**
 * @openapi
 * /public/events:
 *   get:
 *     summary: Browse published free events
 *     tags: [Public Events]
 */
router.get('/events', publicController.listPublicEvents);
router.get('/events/:slug', optionalAuth, publicController.getPublicEventBySlug);
router.post(
  '/events/:slug/register',
  publicRegistrationLimiter,
  validateBody(submitRegistrationSchema),
  publicController.submitPublicRegistration
);
router.post(
  '/events/:slug/report',
  publicRegistrationLimiter,
  validateBody(reportEventSchema),
  publicController.reportPublicEvent
);
router.post(
  '/attachments',
  publicRegistrationLimiter,
  uploadParticipantAttachment.single('file'),
  publicController.uploadPublicFormAttachment
);
router.get('/tickets/:registrationCode', publicController.getPublicTicketByCode);

export default router;
