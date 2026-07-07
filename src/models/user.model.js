const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  telegramId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  username: {
    type: String,
    trim: true
  },
  firstName: {
    type: String,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  fullName: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    index: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  company: {
    type: String,
    trim: true
  },
  service: {
    type: String,
    enum: [
      'Website Development',
      'Mobile App Development',
      'CRM Development',
      'ERP Development',
      'Digital Marketing',
      'SEO',
      'Other',
      null
    ],
    default: null
  },
  requirement: {
    type: String,
    trim: true
  },
  currentState: {
    type: String,
    enum: [
      'AWAITING_NAME',
      'AWAITING_PHONE',
      'AWAITING_EMAIL',
      'AWAITING_COMPANY',
      'AWAITING_SERVICE',
      'AWAITING_REQUIREMENT',
      'COMPLETED',
      null
    ],
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt timestamp before saving
userSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('User', userSchema);
