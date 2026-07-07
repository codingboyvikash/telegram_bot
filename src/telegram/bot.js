const TelegramBot = require('node-telegram-bot-api');
const logger = require('../config/logger');
const CommandsHandler = require('./commands');
const FlowHandler = require('./flow');

let botInstance = null;

const initTelegramBot = () => {
  const token = process.env.BOT_TOKEN;

  if (!token || token.includes('placeholder')) {
    logger.warn('⚠️ BOT_TOKEN is missing or is placeholder. Telegram Bot will NOT start.');
    logger.info('Please configure BOT_TOKEN in the .env file to enable the Telegram Bot interface.');
    return null;
  }

  try {
    logger.info('Initializing Telegram Bot in polling mode...');
    
    // Create bot instance
    const bot = new TelegramBot(token, { polling: true });
    botInstance = bot;

    logger.info('Telegram Bot initialized successfully.');
    logger.dbLog('info', 'Telegram Bot started successfully in polling mode');

    // Handle incoming polling errors to prevent app crashes
    bot.on('polling_error', (error) => {
      logger.error('Telegram Bot Polling Error: %s', error.message);
    });

    // Handle webhook errors
    bot.on('webhook_error', (error) => {
      logger.error('Telegram Bot Webhook Error: %s', error.message);
    });

    // 1. Listen for slash commands
    bot.onText(/^\/start$/, async (msg) => {
      await CommandsHandler.start(bot, msg);
    });

    bot.onText(/^\/help$/, async (msg) => {
      await CommandsHandler.help(bot, msg);
    });

    bot.onText(/^\/contact$/, async (msg) => {
      await CommandsHandler.contact(bot, msg);
    });

    bot.onText(/^\/status$/, async (msg) => {
      await CommandsHandler.status(bot, msg);
    });

    // 2. Listen for text messages & contacts (Step-by-step registration flow)
    bot.on('message', async (msg) => {
      // Ignore slash commands here as they are handled by bot.onText above
      if (msg.text && msg.text.startsWith('/')) {
        return;
      }
      
      await FlowHandler.handleMessage(bot, msg);
    });

    // 3. Listen for Callback Queries (e.g. Inline keyboard button clicks)
    bot.on('callback_query', async (callbackQuery) => {
      await FlowHandler.handleCallbackQuery(bot, callbackQuery);
    });

    return bot;
  } catch (error) {
    logger.error('Failed to initialize Telegram Bot: %s', error.message);
    return null;
  }
};

const getBotInstance = () => botInstance;

module.exports = {
  initTelegramBot,
  getBotInstance
};
