// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

/**
 * Analytics Schema
 * Tracks real-time metrics for expo events
 * 
 * Fields:
 * - expoId: Reference to the Expo event
 * - totalViews: Total number of page views for the expo
 * - boothInteractions: Count of booth interactions (clicks, views, inquiries)
 * - sessionBookings: Count of session registrations
 * - updatedAt: Timestamp of last update
 * 
 * Used By: Admin dashboard for analytics and reporting
 */
const AnalyticsSchema = new mongoose.Schema({
  expoId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Expo',
    required: true 
  },
  totalViews: { 
    type: Number, 
    default: 0,
    min: 0 
  },
  boothInteractions: { 
    type: Number, 
    default: 0,
    min: 0 
  },
  sessionBookings: { 
    type: Number, 
    default: 0,
    min: 0 
  },
  attendeeCount: {
    type: Number,
    default: 0,
    min: 0
  },
  exhibitorCount: {
    type: Number,
    default: 0,
    min: 0
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
}, { timestamps: true });

AnalyticsSchema.index({ expoId: 1 }, { unique: true });

// Export as proper Mongoose model
module.exports = mongoose.model('Analytics', AnalyticsSchema);
