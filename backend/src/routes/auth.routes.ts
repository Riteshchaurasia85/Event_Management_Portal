import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiters';
import { validateBody } from '../middleware/validate';
import {
  forgotPasswordSchema,
  loginSchema,
  registerOrganizationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/auth.validator';

const router = Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a new organization account
 *     tags: [Authentication]
 *     responses:
 *       201:
 *         description: Organization registered
 */
router.post(
  '/register',
  authRateLimiter,
  validateBody(registerOrganizationSchema),
  authController.register
);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Organization login
 *     tags: [Authentication]
 */
router.post('/login', authRateLimiter, validateBody(loginSchema), authController.login);

/**
 * @openapi
 * /auth/admin/login:
 *   post:
 *     summary: Super Administrator login
 *     tags: [Authentication]
 */
router.post(
  '/admin/login',
  authRateLimiter,
  validateBody(loginSchema),
  authController.adminLogin
);

router.post('/refresh', authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.post('/verify-email', validateBody(verifyEmailSchema), authController.verifyEmail);
router.post(
  '/forgot-password',
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  authController.resetPassword
);

export default router;
