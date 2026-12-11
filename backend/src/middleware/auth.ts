import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ORGANIZATION_STATUS, USER_ROLES, UserRole } from '../constants/enums';
import { Organization } from '../models/Organization.model';
import { User } from '../models/User.model';
import { ApiError } from '../utils/apiError';
import { asyncHandler } from '../utils/asyncHandler';

interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  organizationId?: string;
}

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const cookieToken = req.cookies?.accessToken as string | undefined;
    const token = bearerToken || cookieToken;

    if (!token) {
      throw ApiError.unauthorized('Access token is missing');
    }

    let decoded: AccessTokenPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;
    } catch {
      throw ApiError.unauthorized('Invalid or expired access token');
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('User account is inactive or no longer exists');
    }

    if (user.role === USER_ROLES.ORGANIZATION) {
      if (!user.organizationId) {
        throw ApiError.forbidden('Organization membership missing');
      }
      const org = await Organization.findById(user.organizationId).select('status').lean();
      if (!org || org.status !== ORGANIZATION_STATUS.ACTIVE) {
        throw ApiError.forbidden('Your organization account is suspended. Contact platform support.');
      }
    }

    req.user = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      organizationId: user.organizationId?.toString(),
    };

    next();
  }
);

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(ApiError.forbidden('Insufficient permissions for this resource'));
      return;
    }
    next();
  };
}
