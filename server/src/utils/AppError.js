/**
 * Thrown deliberately by controllers for expected failure cases
 * (bad credentials, not found, forbidden, etc). The centralized error
 * handler uses `statusCode` to respond correctly instead of defaulting
 * everything to a 500.
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
