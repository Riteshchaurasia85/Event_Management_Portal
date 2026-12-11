import { Router } from 'express';
import adminRoutes from './admin.routes';
import authRoutes from './auth.routes';
import eventRoutes from './event.routes';
import organizationRoutes from './organization.routes';
import publicRoutes from './public.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'EventFlow API is healthy',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/organizations', organizationRoutes);
router.use('/events', eventRoutes);
router.use('/public', publicRoutes);
router.use('/admin', adminRoutes);

export default router;
