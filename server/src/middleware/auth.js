import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../modules/auth/auth.utils.js';

/**
 * authenticate — verify JWT access token from httpOnly cookie.
 * Attaches `req.user = { id, role }` on success.
 */
export const authenticate = (req, _res, next) => {
  const token = req.cookies?.accessToken;
  if (!token) return next(ApiError.unauthorized('Authentication required'));

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired access token'));
  }
};

/**
 * authorize — check user has one of the required roles.
 * Must be called AFTER authenticate.
 *
 * @param {...string} roles  e.g. authorize('admin'), authorize('admin', 'mentor')
 */
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized('Authentication required'));
  if (!roles.includes(req.user.role)) {
    return next(ApiError.forbidden(`Access restricted to: ${roles.join(', ')}`));
  }
  next();
};
