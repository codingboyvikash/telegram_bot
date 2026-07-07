// Load environment variables early
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./src/config/db');
const logger = require('./src/config/logger');
const apiRoutes = require('./src/routes/api.routes');
const ErrorMiddleware = require('./src/middleware/error.middleware');
const { initTelegramBot, getBotInstance } = require('./src/telegram/bot');

// Create Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Security and utility middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// API logging middleware
app.use((req, res, next) => {
  logger.debug(`[HTTP Request] ${req.method} ${req.originalUrl}`);
  next();
});

// Bind API routes
app.use('/api', apiRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'MetaBlock Telegram CRM Lead Management API is running.',
    endpoints: {
      status: '/api/status',
      crmHealth: '/api/status/crm',
      users: '/api/users',
      leads: '/api/leads',
      logs: '/api/logs'
    }
  });
});

// Global error handler
app.use(ErrorMiddleware);

// Main bootstrap function
const bootstrap = async () => {
  try {
    // 1. Connect to Database
    await connectDB();

    // 2. Start Express Server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });

    // 3. Initialize Telegram Bot
    const bot = initTelegramBot();

    // 4. Graceful Shutdown handlers
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);
      
      // Stop Telegram polling if active
      if (bot) {
        logger.info('Stopping Telegram Bot polling...');
        await bot.stopPolling();
      }

      // Close Express Server
      server.close(() => {
        logger.info('Express server closed.');
      });

      // Close database connection
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close();
        logger.info('MongoDB connection closed.');
      }

      logger.info('Shutdown complete. Exiting.');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error(`Critical Bootstrap Error: ${error.message}`);
    process.exit(1);
  }
};

// Start application
bootstrap();
