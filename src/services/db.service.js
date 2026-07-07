const User = require('../models/user.model');
const Message = require('../models/message.model');
const Lead = require('../models/lead.model');
const Log = require('../models/log.model');
const logger = require('../config/logger');

/**
 * Repository Pattern for Database Access
 */
const DBService = {
  // ==========================================
  // USER REPOSITORY
  // ==========================================
  
  async findUserById(telegramId) {
    try {
      return await User.findOne({ telegramId });
    } catch (error) {
      logger.error('dbService.findUserById error: %s', error.message);
      throw error;
    }
  },

  async createUser(telegramId, initialData = {}) {
    try {
      const user = new User({
        telegramId,
        ...initialData
      });
      return await user.save();
    } catch (error) {
      logger.error('dbService.createUser error: %s', error.message);
      throw error;
    }
  },

  async updateUserState(telegramId, state) {
    try {
      return await User.findOneAndUpdate(
        { telegramId },
        { currentState: state },
        { new: true, upsert: true }
      );
    } catch (error) {
      logger.error('dbService.updateUserState error: %s', error.message);
      throw error;
    }
  },

  async updateUser(telegramId, updateData) {
    try {
      return await User.findOneAndUpdate(
        { telegramId },
        { $set: updateData },
        { new: true, upsert: true }
      );
    } catch (error) {
      logger.error('dbService.updateUser error: %s', error.message);
      throw error;
    }
  },

  async resetUser(telegramId) {
    try {
      return await User.findOneAndUpdate(
        { telegramId },
        {
          $set: {
            fullName: null,
            phone: null,
            email: null,
            company: null,
            service: null,
            requirement: null,
            currentState: null
          }
        },
        { new: true }
      );
    } catch (error) {
      logger.error('dbService.resetUser error: %s', error.message);
      throw error;
    }
  },

  async getAllUsers() {
    try {
      return await User.find().sort({ updatedAt: -1 });
    } catch (error) {
      logger.error('dbService.getAllUsers error: %s', error.message);
      throw error;
    }
  },

  // ==========================================
  // MESSAGE REPOSITORY
  // ==========================================

  async logMessage(telegramId, sender, messageText, rawMessage = null) {
    try {
      const msg = new Message({
        telegramId,
        sender,
        messageText,
        rawMessage
      });
      const savedMsg = await msg.save();
      logger.debug(`[Message Logged] ${sender.toUpperCase()}: ${messageText || '[Media/Contact/Action]'}`);
      return savedMsg;
    } catch (error) {
      logger.error('dbService.logMessage error: %s', error.message);
      throw error;
    }
  },

  async getMessagesByUser(telegramId) {
    try {
      return await Message.find({ telegramId }).sort({ createdAt: 1 });
    } catch (error) {
      logger.error('dbService.getMessagesByUser error: %s', error.message);
      throw error;
    }
  },

  // ==========================================
  // LEAD REPOSITORY
  // ==========================================

  async createLead(leadData) {
    try {
      const lead = new Lead(leadData);
      return await lead.save();
    } catch (error) {
      logger.error('dbService.createLead error: %s', error.message);
      throw error;
    }
  },

  async findLeadByPhone(phone) {
    try {
      return await Lead.findOne({ phone });
    } catch (error) {
      logger.error('dbService.findLeadByPhone error: %s', error.message);
      throw error;
    }
  },

  async getAllLeads() {
    try {
      return await Lead.find().sort({ createdAt: -1 });
    } catch (error) {
      logger.error('dbService.getAllLeads error: %s', error.message);
      throw error;
    }
  },

  // ==========================================
  // LOG REPOSITORY
  // ==========================================

  async createLog(level, message, metadata = {}) {
    try {
      const log = new Log({
        level,
        message,
        metadata
      });
      return await log.save();
    } catch (error) {
      // Just print to stdout to avoid crash loop
      console.error('Failed to save log to DB:', error.message);
    }
  },

  async getAllLogs(limit = 100) {
    try {
      return await Log.find().sort({ timestamp: -1 }).limit(limit);
    } catch (error) {
      logger.error('dbService.getAllLogs error: %s', error.message);
      throw error;
    }
  }
};

module.exports = DBService;
