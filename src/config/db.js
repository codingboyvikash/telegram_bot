const mongoose = require('mongoose');
const logger = require('./logger');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/telegram_crm';
    
    logger.info('Connecting to MongoDB at: %s', mongoUri.replace(/\/\/.*@/, '//***:***@')); // Hide credentials if any
    
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    
    logger.info(`MongoDB Connected successfully: ${conn.connection.host}`);
    
    // Log to DB
    logger.dbLog('info', 'Database connected successfully', { host: conn.connection.host });
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

// Monitor mongoose connection states
mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB connection disconnected');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB connection reestablished');
});

module.exports = connectDB;
