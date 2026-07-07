const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  perfexLeadId: {
    type: Number,
    required: true,
    index: true
  },
  telegramId: {
    type: String,
    required: true,
    index: true
  },
  fullName: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true,
    index: true
  },
  email: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  service: {
    type: String
  },
  requirement: {
    type: String
  },
  status: {
    type: String,
    default: 'New'
  },
  source: {
    type: String,
    default: 'Telegram'
  },
  responseRaw: {
    type: mongoose.Schema.Types.Mixed
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Lead', leadSchema);
