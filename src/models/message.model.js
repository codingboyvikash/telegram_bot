const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  telegramId: {
    type: String,
    required: true,
    index: true
  },
  sender: {
    type: String,
    enum: ['user', 'bot'],
    required: true
  },
  messageText: {
    type: String
  },
  rawMessage: {
    type: mongoose.Schema.Types.Mixed
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('Message', messageSchema);
