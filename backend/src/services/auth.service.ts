import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ORGANIZATION_STATUS, USER_ROLES, UserRole } from '../constants/enums';
import { Organization } from '../models/Organization.model';
import { User } from '../models/User.model';
import { ApiError } from '../utils/apiError';
import { toSlug } from '../utils/slugify';
import { sendPasswordResetEmail, sendVerificationEmail } from './email.service';

const BCRYPT_ROUNDS = 12;

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function signTokens(user: {
  _id: string;
  email: string;
  role: UserRole;
  organizationId?: string;
}) {
  const accessToken = jwt.sign(
    {
      sub: user._id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  const refreshToken = jwt.sign(
    {
      sub: user._id,
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  return { accessToken, refreshToken };
}

async function generateUniqueOrgSlug(name: string): Promise<string> {
  const base = toSlug(name);
  let candidate = base;
  let counter = 1;
  while (await Organization.exists({ slug: candidate })) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

export async function registerOrganization(input: {
  organizationName: string;
  email: string;
  phone: string;
  password: string;
  description: string;
}) {
  const normalizedEmail = input.email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw ApiError.conflict('An account with this email address already exists');
  }

  const existingOrg = await Organization.findOne({ email: normalizedEmail });
  if (existingOrg) {
    throw ApiError.conflict('An organization with this email address already exists');
  }

  const slug = await generateUniqueOrgSlug(input.organizationName);
  const organization = await Organization.create({
    name: input.organizationName.trim(),
    slug,
    email: normalizedEmail,
    phone: input.phone.trim(),
    description: input.description.trim(),
    status: ORGANIZATION_STATUS.ACTIVE,
  });

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const rawVerificationToken = crypto.randomBytes(32).toString('hex');
  const verificationTokenHash = hashToken(rawVerificationToken);

  const user = await User.create({
    organizationId: organization._id,
    name: input.organizationName.trim(),
    email: normalizedEmail,
    passwordHash,
    role: USER_ROLES.ORGANIZATION,
    isEmailVerified: false,
    verificationTokenHash,
    verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    isActive: true,
  });

  const tokens = signTokens({
    _id: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: organization._id.toString(),
  });

  user.refreshTokenHash = hashToken(tokens.refreshToken);
  await user.save();

  const verificationUrl = `${env.FRONTEND_URL}/verify-email?token=${rawVerificationToken}`;
  const emailResult = await sendVerificationEmail({
    to: user.email,
    organizationName: organization.name,
    verificationUrl,
  });

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      organizationId: organization._id.toString(),
    },
    organization: {
      id: organization._id.toString(),
      name: organization.name,
      slug: organization.slug,
      email: organization.email,
      phone: organization.phone,
      description: organization.description,
      status: organization.status,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    emailVerificationStatus: emailResult.status,
    ...(env.NODE_ENV === 'test' ? { devVerificationToken: rawVerificationToken } : {}),
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
  expectedRole?: UserRole;
}) {
  const normalizedEmail = input.email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (input.expectedRole && user.role !== input.expectedRole) {
    throw ApiError.forbidden('Account does not have permission for this portal');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Account is deactivated');
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  let organization = null;
  if (user.role === USER_ROLES.ORGANIZATION) {
    if (!user.organizationId) {
      throw ApiError.forbidden('Organization profile missing');
    }
    organization = await Organization.findById(user.organizationId).lean();
    if (!organization || organization.status !== ORGANIZATION_STATUS.ACTIVE) {
      throw ApiError.forbidden('Your organization is currently suspended');
    }
    if (env.REQUIRE_EMAIL_VERIFICATION && !user.isEmailVerified) {
      throw ApiError.forbidden('Please verify your email address before logging in');
    }
  }

  const tokens = signTokens({
    _id: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: user.organizationId?.toString(),
  });

  user.refreshTokenHash = hashToken(tokens.refreshToken);
  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      organizationId: user.organizationId?.toString(),
    },
    organization: organization
      ? {
          id: organization._id.toString(),
          name: organization.name,
          slug: organization.slug,
          email: organization.email,
          phone: organization.phone,
          description: organization.description,
          logoUrl: organization.logoUrl,
          status: organization.status,
        }
      : null,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function refreshAuthToken(rawRefreshToken: string) {
  let payload: { sub: string; type?: string };
  try {
    payload = jwt.verify(rawRefreshToken, env.JWT_REFRESH_SECRET) as { sub: string; type?: string };
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  if (payload.type !== 'refresh') {
    throw ApiError.unauthorized('Invalid token type');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.isActive || user.refreshTokenHash !== hashToken(rawRefreshToken)) {
    throw ApiError.unauthorized('Refresh session is no longer valid');
  }

  const tokens = signTokens({
    _id: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: user.organizationId?.toString(),
  });

  user.refreshTokenHash = hashToken(tokens.refreshToken);
  await user.save();

  return tokens;
}

export async function logoutUser(userId: string): Promise<void> {
  await User.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: 1 } });
}

export async function verifyEmailToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    verificationTokenHash: tokenHash,
    verificationTokenExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    throw ApiError.badRequest('Verification token is invalid or has expired');
  }

  user.isEmailVerified = true;
  user.verificationTokenHash = undefined;
  user.verificationTokenExpiresAt = undefined;
  await user.save();

  return { verified: true, email: user.email };
}

export async function requestPasswordReset(email: string) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  // Return uniform response to prevent user enumeration
  if (!user) {
    return { requested: true, emailStatus: 'sent' as const };
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = hashToken(rawResetToken);
  user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawResetToken}`;
  const result = await sendPasswordResetEmail({ to: user.email, resetUrl });

  return {
    requested: true,
    emailStatus: result.status,
    ...(env.NODE_ENV === 'test' ? { devResetToken: rawResetToken } : {}),
  };
}

export async function resetPasswordWithToken(rawToken: string, newPassword: string) {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    throw ApiError.badRequest('Password reset token is invalid or has expired');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  user.refreshTokenHash = undefined;
  await user.save();

  return { reset: true };
}
