import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { USER_ROLES } from '../constants/enums';
import { User } from '../models/User.model';

async function runSeed() {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    console.error(
      'Please set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running the admin seed script.'
    );
    process.exit(1);
  }

  await connectDatabase();
  const normalizedEmail = env.ADMIN_EMAIL.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    console.log(`Super Admin user already exists for ${normalizedEmail}`);
  } else {
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await User.create({
      name: env.ADMIN_NAME,
      email: normalizedEmail,
      passwordHash,
      role: USER_ROLES.SUPER_ADMIN,
      isEmailVerified: true,
      isActive: true,
    });
    console.log(`Created Super Admin user for ${normalizedEmail}`);
  }

  await disconnectDatabase();
}

runSeed().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});
