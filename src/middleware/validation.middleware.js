const logger = require('../config/logger');

/**
 * Validation Middleware for REST APIs
 */
const ValidationMiddleware = {
  /**
   * Validate lead manual sync request body
   */
  validateLeadCreate(req, res, next) {
    const { fullName, phone, requirement } = req.body;
    const errors = [];

    if (!fullName || typeof fullName !== 'string' || fullName.trim() === '') {
      errors.push({ field: 'fullName', message: 'Full name is required and must be a string' });
    }

    if (!phone || typeof phone !== 'string' || phone.trim() === '') {
      errors.push({ field: 'phone', message: 'Phone number is required and must be a string' });
    }

    if (!requirement || typeof requirement !== 'string' || requirement.trim() === '') {
      errors.push({ field: 'requirement', message: 'Requirement description is required and must be a string' });
    }

    if (errors.length > 0) {
      logger.warn('Validation failed for lead manual creation: %o', errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  },

  /**
   * Validate pagination query strings
   */
  validatePagination(req, res, next) {
    let { page, limit } = req.query;

    if (page) {
      const parsedPage = parseInt(page, 10);
      if (isNaN(parsedPage) || parsedPage <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Query parameter "page" must be a positive integer'
        });
      }
      req.query.page = parsedPage;
    } else {
      req.query.page = 1;
    }

    if (limit) {
      const parsedLimit = parseInt(limit, 10);
      if (isNaN(parsedLimit) || parsedLimit <= 0 || parsedLimit > 100) {
        return res.status(400).json({
          success: false,
          message: 'Query parameter "limit" must be a positive integer up to 100'
        });
      }
      req.query.limit = parsedLimit;
    } else {
      req.query.limit = 20;
    }

    next();
  }
};

module.exports = ValidationMiddleware;
