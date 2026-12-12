import { ApiError } from '../utils/apiError.js';
import { User } from '../models/User.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { env } from '../config/env.js';

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : req.cookies?.[env.ACCESS_TOKEN_COOKIE_NAME];

  if (!token) {
    return next(new ApiError(401, 'Authentication required', 'AUTH_REQUIRED'));
  }

  try {
    req.auth = verifyAccessToken(token);
    if (req.auth && req.auth.sub) {
      req.auth.userId = req.auth.sub;
    }
    return next();
  } catch {
    return next(new ApiError(401, 'Invalid or expired token', 'AUTH_INVALID_TOKEN'));
  }
}

// For routes that change data: the client's /verify gate is UI only, so enforce it here too.
export async function requireVerified(req, _res, next) {
  try {
    const user = await User.findById(req.auth.userId).select('status emailVerified emailVerifiedAt').lean();
    if (!user || user.status === 'suspended' || user.status === 'deleted') {
      return next(new ApiError(403, 'This account is not active', 'AUTH_ACCOUNT_DISABLED'));
    }
    if (!user.emailVerified && !user.emailVerifiedAt) {
      return next(new ApiError(403, 'Verify your email to continue', 'AUTH_EMAIL_NOT_VERIFIED'));
    }
    return next();
  } catch (err) {
    return next(err);
  }
}
