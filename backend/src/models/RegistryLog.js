// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

const registryLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['admin', 'exhibitor', 'attendee'],
    required: true
  },
  action: {
    type: String,
    enum: ['login', 'logout', 'registration', 'password-reset'],
    default: 'login'
  },
  verification: {
    type: String,
    enum: ['pending', 'under-review', 'verified', 'approved', 'rejected'],
    default: 'pending'
  },
  ipAddress: String,
  userAgent: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Compound indexes for efficient querying
registryLogSchema.index({ timestamp: -1 });
registryLogSchema.index({ role: 1 });
registryLogSchema.index({ action: 1 });
registryLogSchema.index({ role: 1, timestamp: -1 });

module.exports = mongoose.model('RegistryLog', registryLogSchema);
