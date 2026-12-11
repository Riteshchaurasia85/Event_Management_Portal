import { UserRole } from '../constants/enums';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        role: UserRole;
        organizationId?: string;
      };
    }
  }
}

export {};
