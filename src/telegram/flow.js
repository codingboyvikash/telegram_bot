const DBService = require('../services/db.service');
const PerfexService = require('../services/perfex.service');
const logger = require('../config/logger');

// Email Validation helper
const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

const FlowHandler = {
  /**
   * Main entry point for processing incoming messages in the conversation flow
   */
  async handleMessage(bot, msg) {
    const telegramId = String(msg.chat.id);
    const text = msg.text ? msg.text.trim() : null;

    try {
      // Find or create user state in DB
      let user = await DBService.findUserById(telegramId);
      
      if (!user) {
        // Create user with idle state
        user = await DBService.createUser(telegramId, {
          username: msg.chat.username || '',
          firstName: msg.chat.first_name || '',
          lastName: msg.chat.last_name || '',
          currentState: null
        });
      }

      // If user has no active state, ignore messages (handled by commands or default welcome)
      if (!user.currentState) {
        // If they send normal text and are idle, we can prompt them to use /start
        if (text && !text.startsWith('/')) {
          const promptMsg = "Welcome to MetaBlock Technologies. Please type /start to register a request.";
          const sentMsg = await bot.sendMessage(telegramId, promptMsg);
          await DBService.logMessage(telegramId, 'bot', promptMsg, sentMsg);
        }
        return;
      }

      // Log incoming user message
      await DBService.logMessage(telegramId, 'user', text || '[Media/Contact/Action]', msg);

      // Execute flow based on current state
      switch (user.currentState) {
        case 'AWAITING_NAME':
          await this.handleNameInput(bot, user, text);
          break;
          
        case 'AWAITING_PHONE':
          await this.handlePhoneInput(bot, user, msg);
          break;
          
        case 'AWAITING_EMAIL':
          await this.handleEmailInput(bot, user, text);
          break;
          
        case 'AWAITING_COMPANY':
          await this.handleCompanyInput(bot, user, text);
          break;
          
        case 'AWAITING_REQUIREMENT':
          await this.handleRequirementInput(bot, user, text);
          break;
          
        default:
          logger.warn(`User ${telegramId} is in unhandled state: ${user.currentState}`);
          break;
      }
    } catch (error) {
      logger.error('Error handling message in flow: %s', error.message);
      bot.sendMessage(telegramId, 'Sorry, something went wrong. Please try /start to reset the flow.');
    }
  },

  /**
   * Step 2: Handle Name Input
   */
  async handleNameInput(bot, user, text) {
    const telegramId = user.telegramId;

    if (!text || text.startsWith('/')) {
      const errorMsg = 'Please enter a valid Full Name. What is your Full Name?';
      const sentMsg = await bot.sendMessage(telegramId, errorMsg);
      await DBService.logMessage(telegramId, 'bot', errorMsg, sentMsg);
      return;
    }

    // Save Full Name and advance state
    await DBService.updateUser(telegramId, {
      fullName: text,
      currentState: 'AWAITING_PHONE'
    });

    const askPhoneMsg = `Hi ${text}, please share your phone number using the contact button below.`;
    
    // Create keyboard with request_contact = true
    const phoneKeyboard = {
      reply_markup: {
        keyboard: [
          [{ text: '📱 Share Mobile Number', request_contact: true }]
        ],
        resize_keyboard: true,
        one_time_keyboard: true
      }
    };

    const sentMsg = await bot.sendMessage(telegramId, askPhoneMsg, phoneKeyboard);
    await DBService.logMessage(telegramId, 'bot', askPhoneMsg, sentMsg);
  },

  /**
   * Step 3: Handle Phone Input
   */
  async handlePhoneInput(bot, user, msg) {
    const telegramId = user.telegramId;
    let phoneNumber = null;

    // Check if the user shared contact or typed phone number
    if (msg.contact && msg.contact.phone_number) {
      phoneNumber = msg.contact.phone_number;
    } else {
      // Prompt user to use the button specifically as requested
      const promptMsg = 'Please use the button below to share your phone number securely.';
      const phoneKeyboard = {
        reply_markup: {
          keyboard: [
            [{ text: '📱 Share Mobile Number', request_contact: true }]
          ],
          resize_keyboard: true,
          one_time_keyboard: true
        }
      };
      const sentMsg = await bot.sendMessage(telegramId, promptMsg, phoneKeyboard);
      await DBService.logMessage(telegramId, 'bot', promptMsg, sentMsg);
      return;
    }

    // Save Phone and advance state
    await DBService.updateUser(telegramId, {
      phone: phoneNumber,
      currentState: 'AWAITING_EMAIL'
    });

    const askEmailMsg = 'Please enter your *Email Address* (Optional), or click *Skip Email* below.';
    const emailKeyboard = {
      reply_markup: {
        keyboard: [
          [{ text: 'Skip Email ⏭️' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: true
      },
      parse_mode: 'Markdown'
    };

    const sentMsg = await bot.sendMessage(telegramId, askEmailMsg, emailKeyboard);
    await DBService.logMessage(telegramId, 'bot', askEmailMsg, sentMsg);
  },

  /**
   * Step 4: Handle Email Input
   */
  async handleEmailInput(bot, user, text) {
    const telegramId = user.telegramId;
    let email = null;

    if (text === 'Skip Email ⏭️') {
      email = '';
    } else {
      if (!text || !validateEmail(text)) {
        const errorMsg = 'Please enter a valid email address (e.g. name@domain.com) or click *Skip Email*.';
        const emailKeyboard = {
          reply_markup: {
            keyboard: [
              [{ text: 'Skip Email ⏭️' }]
            ],
            resize_keyboard: true,
            one_time_keyboard: true
          },
          parse_mode: 'Markdown'
        };
        const sentMsg = await bot.sendMessage(telegramId, errorMsg, emailKeyboard);
        await DBService.logMessage(telegramId, 'bot', errorMsg, sentMsg);
        return;
      }
      email = text.toLowerCase();
    }

    // Save Email and advance state
    await DBService.updateUser(telegramId, {
      email: email,
      currentState: 'AWAITING_COMPANY'
    });

    const askCompanyMsg = 'Please enter your *Company Name* (Optional), or click *Skip Company* below.';
    const companyKeyboard = {
      reply_markup: {
        keyboard: [
          [{ text: 'Skip Company ⏭️' }]
        ],
        resize_keyboard: true,
        one_time_keyboard: true
      },
      parse_mode: 'Markdown'
    };

    const sentMsg = await bot.sendMessage(telegramId, askCompanyMsg, companyKeyboard);
    await DBService.logMessage(telegramId, 'bot', askCompanyMsg, sentMsg);
  },

  /**
   * Step 5: Handle Company Input
   */
  async handleCompanyInput(bot, user, text) {
    const telegramId = user.telegramId;
    let company = null;

    if (text === 'Skip Company ⏭️') {
      company = '';
    } else {
      if (!text || text.startsWith('/')) {
        const errorMsg = 'Please enter a valid company name or click *Skip Company*.';
        const companyKeyboard = {
          reply_markup: {
            keyboard: [
              [{ text: 'Skip Company ⏭️' }]
            ],
            resize_keyboard: true,
            one_time_keyboard: true
          },
          parse_mode: 'Markdown'
        };
        const sentMsg = await bot.sendMessage(telegramId, errorMsg, companyKeyboard);
        await DBService.logMessage(telegramId, 'bot', errorMsg, sentMsg);
        return;
      }
      company = text;
    }

    // Save Company and advance state
    await DBService.updateUser(telegramId, {
      company: company,
      currentState: 'AWAITING_SERVICE'
    });

    const askServiceMsg = 'Please select the service you require:';
    const serviceKeyboard = {
      reply_markup: {
        inline_keyboard: [
          [{ text: '🖥️ Website Development', callback_data: 'service_Website Development' }],
          [{ text: '📱 Mobile App Development', callback_data: 'service_Mobile App Development' }],
          [{ text: '⚙️ CRM Development', callback_data: 'service_CRM Development' }],
          [{ text: '🏢 ERP Development', callback_data: 'service_ERP Development' }],
          [{ text: '📈 Digital Marketing', callback_data: 'service_Digital Marketing' }],
          [{ text: '🔍 SEO', callback_data: 'service_SEO' }],
          [{ text: '❓ Other', callback_data: 'service_Other' }]
        ]
      }
    };

    // Before showing inline keyboard, we clear the reply keyboard layout
    const clearKeyboardMsg = await bot.sendMessage(telegramId, 'Setting up options...', {
      reply_markup: { remove_keyboard: true }
    });
    // Delete the temporary cleanup message to keep chat clean
    await bot.deleteMessage(telegramId, clearKeyboardMsg.message_id).catch(() => {});

    const sentMsg = await bot.sendMessage(telegramId, askServiceMsg, serviceKeyboard);
    await DBService.logMessage(telegramId, 'bot', askServiceMsg, sentMsg);
  },

  /**
   * Step 6: Handle Callback Query (Service Selection)
   */
  async handleCallbackQuery(bot, callbackQuery) {
    const telegramId = String(callbackQuery.message.chat.id);
    const data = callbackQuery.data;

    try {
      if (!data.startsWith('service_')) return;
      
      const selectedService = data.replace('service_', '');
      
      // Find user
      const user = await DBService.findUserById(telegramId);
      if (!user || user.currentState !== 'AWAITING_SERVICE') {
        await bot.answerCallbackQuery(callbackQuery.id, { text: 'Invalid state. Please start over.' });
        return;
      }

      logger.info('User %s selected service: %s', telegramId, selectedService);

      // Save Selected Service and advance state
      await DBService.updateUser(telegramId, {
        service: selectedService,
        currentState: 'AWAITING_REQUIREMENT'
      });

      // Answer callback query to stop loading state in Telegram client
      await bot.answerCallbackQuery(callbackQuery.id);

      // Edit message to reflect chosen service (provides premium user feedback)
      const editServiceMsg = `Service Selected: *${selectedService}*`;
      await bot.editMessageText(editServiceMsg, {
        chat_id: telegramId,
        message_id: callbackQuery.message.message_id,
        parse_mode: 'Markdown'
      }).catch(() => {});

      const askRequirementMsg = 'Please describe your requirement in detail.';
      const sentMsg = await bot.sendMessage(telegramId, askRequirementMsg);
      
      await DBService.logMessage(telegramId, 'bot', askRequirementMsg, sentMsg);
    } catch (error) {
      logger.error('Error handling service callback query: %s', error.message);
    }
  },

  /**
   * Step 7-10: Handle Requirement Input & Lead Synced to CRM
   */
  async handleRequirementInput(bot, user, text) {
    const telegramId = user.telegramId;

    if (!text || text.startsWith('/')) {
      const errorMsg = 'Please enter a valid description for your requirement.';
      const sentMsg = await bot.sendMessage(telegramId, errorMsg);
      await DBService.logMessage(telegramId, 'bot', errorMsg, sentMsg);
      return;
    }

    // Temporarily save requirement and mark state as COMPLETED to prevent duplicate handlers firing
    const updatedUser = await DBService.updateUser(telegramId, {
      requirement: text,
      currentState: 'COMPLETED'
    });

    // Notify user that we are processing their request
    const processMsg = 'Processing your request... Please wait.';
    const loadingMsg = await bot.sendMessage(telegramId, processMsg);

    try {
      // Step 9: Search existing Lead in Perfex CRM using phone number
      const existingLead = await PerfexService.findLeadByPhone(updatedUser.phone);

      if (existingLead) {
        // Lead exists - Do not create duplicate Lead
        logger.info('Duplicate Lead detected for user phone: %s. Skipping Perfex CRM lead creation.', updatedUser.phone);
        
        // Save latest conversation record in MongoDB leads collection as reference
        await DBService.createLead({
          perfexLeadId: existingLead.id,
          telegramId: telegramId,
          fullName: updatedUser.fullName,
          phone: updatedUser.phone,
          email: updatedUser.email,
          company: updatedUser.company,
          service: updatedUser.service,
          requirement: updatedUser.requirement,
          status: existingLead.status_name || 'Existing',
          source: existingLead.source_name || 'Telegram',
          responseRaw: existingLead
        });

        // Delete loading message
        await bot.deleteMessage(telegramId, loadingMsg.message_id).catch(() => {});

        const replyDuplicate = 'Our team has already received your request.';
        const sentMsg = await bot.sendMessage(telegramId, replyDuplicate);
        await DBService.logMessage(telegramId, 'bot', replyDuplicate, sentMsg);

        // Reset user state to null (idle)
        await DBService.updateUserState(telegramId, null);
        return;
      }

      // Lead does not exist - Create Lead using Perfex CRM REST API
      const result = await PerfexService.createLead(updatedUser);
      
      // Save details locally in MongoDB leads collection
      const newLeadRecord = await DBService.createLead({
        perfexLeadId: result.id || result.leadid || 0,
        telegramId: telegramId,
        fullName: updatedUser.fullName,
        phone: updatedUser.phone,
        email: updatedUser.email,
        company: updatedUser.company,
        service: updatedUser.service,
        requirement: updatedUser.requirement,
        status: 'New',
        source: 'Telegram',
        responseRaw: result
      });

      // Delete loading message
      await bot.deleteMessage(telegramId, loadingMsg.message_id).catch(() => {});

      // Step 10: Successful lead creation response
      const successReply = `Thank you.\n\nYour request has been submitted successfully.\n\nOur team will contact you shortly.`;
      
      const sentMsg = await bot.sendMessage(telegramId, successReply);
      await DBService.logMessage(telegramId, 'bot', successReply, sentMsg);

      // Log DB audit log
      await logger.dbLog('info', 'Lead submitted and created in Perfex CRM', {
        telegramId,
        leadId: newLeadRecord.perfexLeadId,
        name: updatedUser.fullName,
        phone: updatedUser.phone
      });

      // Reset user state to null (idle)
      await DBService.updateUserState(telegramId, null);
    } catch (crmError) {
      logger.error('Perfex CRM Lead processing failed: %s', crmError.message);
      
      // Delete loading message
      await bot.deleteMessage(telegramId, loadingMsg.message_id).catch(() => {});
      
      // Fallback: If CRM sync fails, we let them know we saved it locally and will retry
      const failReply = `Thank you. Your request has been logged locally. Our systems are currently syncing with the main CRM, and your reference will be generated shortly.`;
      const sentMsg = await bot.sendMessage(telegramId, failReply);
      await DBService.logMessage(telegramId, 'bot', failReply, sentMsg);

      // Leave state in completed or null but log error in database logs
      await DBService.updateUserState(telegramId, null);
      await logger.dbLog('error', `CRM synchronization error: ${crmError.message}`, {
        telegramId,
        fullName: updatedUser.fullName,
        phone: updatedUser.phone
      });
    }
  }
};

module.exports = FlowHandler;
