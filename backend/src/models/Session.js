const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true },
  title: { type: String, required: true }, // Topic
  speaker: { type: String, required: true },
  location: { type: String, required: true }, // e.g., Hall A, Room 2
  description: { type: String }, // Session description
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  capacity: { type: Number, min: 1, default: 50 }
});

sessionSchema.index({ expoId: 1, startTime: 1 });

module.exports = mongoose.model('Session', sessionSchema);