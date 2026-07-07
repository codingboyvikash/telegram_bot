const DBService = require('../services/db.service');
const PerfexService = require('../services/perfex.service');
const logger = require('../config/logger');

// Company contact details
const CONTACT_INFO = `
🏢 *MetaBlock Technologies*

For any direct inquiries or business support, feel free to reach out to us:

🌐 *Website:* [https://metablocktech.com](https://metablocktech.com)
📧 *Email:* info@metablocktech.com
📞 *Phone:* +91 935 859 3003
📍 *Office:* Jaipur, Rajasthan, India
`;

// Help information
const HELP_INFO = `
💡 *How to use MetaBlock Bot:*

This bot allows you to submit project requirements and register as a lead directly in our CRM.

*Commands List:*
🚀 /start \- Start or reset the registration process
❓ /help \- Display this help message
📞 /contact \- View our contact details
📊 /status \- Check your lead submission status

*Registration Steps:*
1. Enter your Full Name.
2. Share your phone number using the contact button.
3. Provide your Email (Optional).
4. Provide your Company name (Optional).
5. Select a Service you need.
6. Describe your requirement.
`;

const CommandsHandler = {
  /**
   * Handle /start command
   */
  async start(bot, msg) {
    const telegramId = String(msg.chat.id);
    const username = msg.chat.username || '';
    const firstName = msg.chat.first_name || '';
    const lastName = msg.chat.last_name || '';

    try {
      logger.info('User /start triggered: %s (%s)', telegramId, username);

      // Log command in database
      await DBService.logMessage(telegramId, 'user', '/start', msg);

      // Reset any existing conversational flow for this user
      await DBService.updateUser(telegramId, {
        username,
        firstName,
        lastName,
        currentState: 'AWAITING_NAME',
        fullName: null,
        phone: null,
        email: null,
        company: null,
        service: null,
        requirement: null
      });

      const welcomeMsg = `Welcome to *MetaBlock Technologies*.\n\nWhat is your *Full Name*?`;
      
      const sentMsg = await bot.sendMessage(telegramId, welcomeMsg, {
        parse_mode: 'Markdown'
      });

      // Log bot response in database
      await DBService.logMessage(telegramId, 'bot', welcomeMsg, sentMsg);
    } catch (error) {
      logger.error('Error in /start command: %s', error.message);
    }
  },

  /**
   * Handle /help command
   */
  async help(bot, msg) {
    const telegramId = String(msg.chat.id);
    try {
      await DBService.logMessage(telegramId, 'user', '/help', msg);
      
      const sentMsg = await bot.sendMessage(telegramId, HELP_INFO, {
        parse_mode: 'MarkdownV2',
        disable_web_page_preview: true
      });

      await DBService.logMessage(telegramId, 'bot', HELP_INFO, sentMsg);
    } catch (error) {
      logger.error('Error in /help command: %s', error.message);
    }
  },

  /**
   * Handle /contact command
   */
  async contact(bot, msg) {
    const telegramId = String(msg.chat.id);
    try {
      await DBService.logMessage(telegramId, 'user', '/contact', msg);

      const sentMsg = await bot.sendMessage(telegramId, CONTACT_INFO, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      });

      await DBService.logMessage(telegramId, 'bot', CONTACT_INFO, sentMsg);
    } catch (error) {
      logger.error('Error in /contact command: %s', error.message);
    }
  },

  /**
   * Handle /status command
   */
  async status(bot, msg) {
    const telegramId = String(msg.chat.id);
    try {
      await DBService.logMessage(telegramId, 'user', '/status', msg);

      // Check if user exists in our DB
      const user = await DBService.findUserById(telegramId);
      if (!user || (!user.phone && !user.fullName)) {
        const noLeadMsg = "No lead submission found for your account. Type /start to submit a project request.";
        const sentMsg = await bot.sendMessage(telegramId, noLeadMsg);
        await DBService.logMessage(telegramId, 'bot', noLeadMsg, sentMsg);
        return;
      }

      // Check if a lead was registered locally
      const lead = await DBService.findLeadByPhone(user.phone || '');
      
      let statusReply = `📊 *Lead Submission Status:*\n\n`;
      statusReply += `👤 *Name:* ${user.fullName || 'Not complete'}\n`;
      statusReply += `📱 *Phone:* ${user.phone || 'Not complete'}\n`;
      statusReply += `💼 *Service:* ${user.service || 'Not complete'}\n`;
      
      if (lead) {
        statusReply += `🆔 *CRM Lead ID:* ${lead.perfexLeadId}\n`;
        statusReply += `🔄 *CRM Status:* \`${lead.status}\` (Telegram)\n`;
        statusReply += `📅 *Submitted On:* ${new Date(lead.createdAt).toLocaleDateString()}\n\n`;
        statusReply += `Our sales team has received your details and will contact you soon.`;
      } else {
        if (user.currentState && user.currentState !== 'COMPLETED') {
          statusReply += `⏳ *Status:* Registration In-Progress (Current Step: \`${user.currentState}\`)\n\n`;
          statusReply += `Please complete the questionnaire or type /start to restart.`;
        } else {
          statusReply += `⚠️ *Status:* Registered locally, but not synced to CRM. ID check pending.`;
        }
      }

      const sentMsg = await bot.sendMessage(telegramId, statusReply, {
        parse_mode: 'Markdown'
      });

      await DBService.logMessage(telegramId, 'bot', statusReply, sentMsg);
    } catch (error) {
      logger.error('Error in /status command: %s', error.message);
      bot.sendMessage(telegramId, "An error occurred while retrieving your status. Please try again later.");
    }
  }
};

module.exports = CommandsHandler;
