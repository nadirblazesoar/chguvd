const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: String, 
    enum: ['admin', 'exhibitor', 'attendee'], 
    default: 'attendee' 
  },
  
  // SECURITY: Track which admin created/owns this user
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  companyDetails: {
    companyName: String,
    description: String,
    logoUrl: String
  },
  contactInfo: {
    phone: String,
    website: String
  },

  bookmarkedSessions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Session' }],
  registeredSessions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Session' }],
  registeredWorkshops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Workshop' }],
  
  boothId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Booth',
    default: null
  },

  docStatus: {
    type: String,
    enum: ['pending', 'under-review', 'verified', 'approved', 'rejected'],
    default: 'pending'
  },

  resetPasswordToken: String,
  resetPasswordExpire: Date
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);