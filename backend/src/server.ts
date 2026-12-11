import bcrypt from 'bcryptjs';
import app from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { USER_ROLES } from './constants/enums';
import { User } from './models/User.model';

async function bootstrapAdminFromEnv(): Promise<void> {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return;
  }
  const existing = await User.findOne({ email: env.ADMIN_EMAIL.toLowerCase() });
  if (!existing) {
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await User.create({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL.toLowerCase(),
      passwordHash,
      role: USER_ROLES.SUPER_ADMIN,
      isEmailVerified: true,
      isActive: true,
    });
    console.info('[Bootstrap] Platform Super Admin account initialized from environment.');
  }
}

async function startServer() {
  try {
    await connectDatabase();
    await bootstrapAdminFromEnv();

    const server = app.listen(env.PORT, () => {
      console.log(`[Server] EventFlow API running on http://localhost:${env.PORT}`);
      console.log(`[Swagger] API Docs available at http://localhost:${env.PORT}/api/docs`);
      console.log(
        `[Integrations] Cloudinary: ${env.isCloudinaryConfigured ? 'configured' : 'awaiting credentials (using local fallback)'} | Email SMTP: ${env.isEmailConfigured ? 'configured' : 'awaiting credentials'}`
      );
    });

    const shutdown = async () => {
      console.log('[Server] Shutting down gracefully...');
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('[Server] Startup failed:', error);
    process.exit(1);
  }
}

startServer();
