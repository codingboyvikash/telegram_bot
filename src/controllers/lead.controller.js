const DBService = require('../services/db.service');
const PerfexService = require('../services/perfex.service');
const logger = require('../config/logger');

const LeadController = {
  /**
   * List all lead sync records saved in local MongoDB
   */
  async getAllLeads(req, res, next) {
    try {
      const leads = await DBService.getAllLeads();
      res.json({
        success: true,
        count: leads.length,
        data: leads
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Manually trigger a lead creation in Perfex CRM from a Telegram user's collected details
   */
  async syncLeadManually(req, res, next) {
    try {
      const { telegramId } = req.body;
      
      const user = await DBService.findUserById(telegramId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: `Telegram User with ID ${telegramId} not found`
        });
      }

      if (!user.phone || !user.fullName) {
        return res.status(400).json({
          success: false,
          message: 'User profile does not contain required fields (fullName, phone) to create a lead.'
        });
      }

      // Check if lead already exists in CRM
      logger.info('Admin manually triggered sync for user %s', telegramId);
      const existingLead = await PerfexService.findLeadByPhone(user.phone);
      
      if (existingLead) {
        return res.status(409).json({
          success: false,
          message: 'A matching lead with this phone number already exists in Perfex CRM.',
          data: existingLead
        });
      }

      // Create lead in Perfex CRM
      const result = await PerfexService.createLead(user);

      // Save details locally in MongoDB
      const leadRecord = await DBService.createLead({
        perfexLeadId: result.id || result.leadid || 0,
        telegramId: user.telegramId,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        company: user.company,
        service: user.service,
        requirement: user.requirement,
        status: 'New',
        source: 'Telegram',
        responseRaw: result
      });

      res.status(201).json({
        success: true,
        message: 'Lead created successfully in Perfex CRM',
        data: leadRecord
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Health check endpoint to test connection to Perfex CRM REST API
   */
  async checkPerfexHealth(req, res, next) {
    try {
      const isHealthy = await PerfexService.testConnection();
      
      res.json({
        success: true,
        status: isHealthy ? 'healthy' : 'unhealthy',
        message: isHealthy 
          ? 'Successfully connected to Perfex CRM REST API' 
          : 'Could not connect to Perfex CRM REST API. Please check your credentials and network connection.'
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = LeadController;
