/**
 * Single place where every thrown/forwarded error becomes an HTTP response.
 * Controllers do their own try/catch and call next(err); this just decides
 * *how* to phrase the response based on what kind of error it is, so we
 * never leak a raw Mongoose stack trace but also never collapse every
 * failure into a meaningless "Server Error".
 */
function errorHandler(err, req, res, next) {
  // Operational errors we threw ourselves already know their status + message.
  if (err.isOperational) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Mongoose schema validation failures -> collect the field-level messages.
  if (err.name === 'ValidationError') {
    const fieldMessages = Object.values(err.errors).map((fieldErr) => fieldErr.message);
    return res.status(400).json({ message: fieldMessages.join('; ') });
  }

  // Duplicate unique-index write (e.g. email already registered).
  if (err.code === 11000) {
    const duplicatedField = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ message: `That ${duplicatedField} is already in use` });
  }

  // Malformed ObjectId in a route param (e.g. /quizzes/not-an-id).
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid identifier: ${err.value}` });
  }

  // Anything unexpected: log full detail server-side, keep the client response generic
  // (but still informative — distinct from a bare "Server Error").
  console.error('Unhandled error:', err);
  return res.status(500).json({ message: 'Something went wrong processing that request' });
}

function notFoundHandler(req, res) {
  res.status(404).json({ message: `No route matches ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFoundHandler };
