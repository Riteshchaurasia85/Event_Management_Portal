import { Request, Response } from 'express';
import { env } from '../config/env';
import { USER_ROLES } from '../constants/enums';
import { Organization } from '../models/Organization.model';
import { User } from '../models/User.model';
import * as authService from '../services/auth.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const isProd = env.NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerOrganization(req.body);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  sendSuccess(res, 201, 'Organization registered successfully', result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser({
    email: req.body.email,
    password: req.body.password,
    expectedRole: USER_ROLES.ORGANIZATION,
  });
  setAuthCookies(res, result.accessToken, result.refreshToken);
  sendSuccess(res, 200, 'Login successful', result);
});

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser({
    email: req.body.email,
    password: req.body.password,
    expectedRole: USER_ROLES.SUPER_ADMIN,
  });
  setAuthCookies(res, result.accessToken, result.refreshToken);
  sendSuccess(res, 200, 'Administrator login successful', result);
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = (req.body?.refreshToken as string) || (req.cookies?.refreshToken as string);
  if (!rawToken) {
    throw ApiError.unauthorized('Refresh token is required');
  }
  const tokens = await authService.refreshAuthToken(rawToken);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  sendSuccess(res, 200, 'Session refreshed', tokens);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await authService.logoutUser(req.user.userId);
  }
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  sendSuccess(res, 200, 'Logged out successfully', null);
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const user = await User.findById(req.user.userId).lean();
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  let organization = null;
  if (user.organizationId) {
    organization = await Organization.findById(user.organizationId).lean();
  }

  sendSuccess(res, 200, 'Profile fetched', {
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
          website: organization.website,
          status: organization.status,
        }
      : null,
  });
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.verifyEmailToken(req.body.token);
  sendSuccess(res, 200, 'Email verified successfully', result);
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestPasswordReset(req.body.email);
  sendSuccess(
    res,
    200,
    'If an account exists with that email, a password reset link has been prepared.',
    result
  );
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resetPasswordWithToken(req.body.token, req.body.password);
  sendSuccess(res, 200, 'Password reset successfully', result);
});
