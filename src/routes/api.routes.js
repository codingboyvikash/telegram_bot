const express = require('express');
const router = express.Router();
const UserController = require('../controllers/user.controller');
const LeadController = require('../controllers/lead.controller');
const DBService = require('../services/db.service');

// ==========================================
// USER API ROUTES
// ==========================================
router.get('/users', UserController.getAllUsers);
router.get('/users/:id', UserController.getUserById);
router.post('/users/:id/reset', UserController.resetUserFlow);

// ==========================================
// LEAD API ROUTES
// ==========================================
router.get('/leads', LeadController.getAllLeads);
router.post('/leads/sync', LeadController.syncLeadManually);

// ==========================================
// SYSTEM STATUS / HEALTH ROUTES
// ==========================================
router.get('/status/crm', LeadController.checkPerfexHealth);

// Express api route to check general server status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    status: 'online',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ==========================================
// LOGS API ROUTE
// ==========================================
router.get('/logs', async (req, res, next) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 50;
    const logs = await DBService.getAllLogs(limit);
    res.json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
