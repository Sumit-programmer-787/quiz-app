const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const User = require('../models/User');

/**
 * Verifies the Bearer token and attaches the authenticated user to
 * `req.currentUser`. We re-fetch the user (rather than trusting the JWT
 * payload alone) so that a role change or account deletion takes effect
 * immediately instead of staying valid until the token naturally expires.
 */
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication token missing or malformed', 401));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const account = await User.findById(payload.sub);

    if (!account) {
      return next(new AppError('Account for this token no longer exists', 401));
    }

    req.currentUser = account;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Session expired, please log in again', 401));
    }
    return next(new AppError('Invalid authentication token', 401));
  }
}

/**
 * Gatekeeps admin-only endpoints. Must run after requireAuth so
 * req.currentUser is already populated.
 */
function requireAdmin(req, res, next) {
  if (!req.currentUser || req.currentUser.role !== 'admin') {
    return next(new AppError('This action requires administrator privileges', 403));
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
