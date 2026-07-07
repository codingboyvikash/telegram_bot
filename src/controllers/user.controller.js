const DBService = require('../services/db.service');
const logger = require('../config/logger');

const UserController = {
  /**
   * List all Telegram users registered in MongoDB
   */
  async getAllUsers(req, res, next) {
    try {
      const users = await DBService.getAllUsers();
      res.json({
        success: true,
        count: users.length,
        data: users
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get specific user profile and chat history
   */
  async getUserById(req, res, next) {
    try {
      const { id } = req.params;
      const user = await DBService.findUserById(id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: `User with Telegram ID ${id} not found`
        });
      }

      // Fetch chat messages
      const messages = await DBService.getMessagesByUser(id);

      res.json({
        success: true,
        data: {
          profile: user,
          messages
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Reset user conversation flow manually
   */
  async resetUserFlow(req, res, next) {
    try {
      const { id } = req.params;
      const user = await DBService.findUserById(id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: `User with Telegram ID ${id} not found`
        });
      }

      const updatedUser = await DBService.resetUser(id);
      logger.info('Admin manually reset flow for user: %s', id);

      res.json({
        success: true,
        message: `Conversational state reset successfully for user ${id}`,
        data: updatedUser
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = UserController;
