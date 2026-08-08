import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { UserRole } from '../models/User';

/**
 * Role-Based Access Control middleware.
 * Pass allowed roles as arguments. Admin always has access.
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const userRole = req.user.role;

    // Admin always has access to everything
    if (userRole === 'admin' || allowedRoles.includes(userRole)) {
      next();
      return;
    }

    res.status(403).json({
      message: 'Access denied. You do not have permission to access this resource.',
    });
  };
};
