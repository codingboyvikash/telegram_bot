const logger = require('../config/logger');

/**
 * Global Error Handler Middleware
 */
const ErrorMiddleware = (err, req, res, next) => {
  logger.error('API Error: %s\nStack: %s', err.message, err.stack);

  const status = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    success: false,
    status,
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
};

module.exports = ErrorMiddleware;
