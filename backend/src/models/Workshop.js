// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

const workshopSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    instructor: {
        type: String,
        required: true
    },
    startTime: {
        type: Date,
        required: true
    },
    endTime: {
        type: Date,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    capacity: {
        type: Number,
        default: 50
    },
    registeredAttendees: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    expoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Expo',
        required: true
    },
    category: {
        type: String,
        enum: ['Technical', 'Business', 'Creative', 'Professional Development', 'Networking', 'Other'],
        default: 'Other'
    },
    level: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        default: 'Beginner'
    },
    materials: [String], // URLs or file paths for workshop materials
    maxAttendees: {
        type: Number,
        required: true,
        default: 50
    },
    status: {
        type: String,
        enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
        default: 'upcoming'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

// Index for efficient queries
workshopSchema.index({ expoId: 1, startTime: 1 });
workshopSchema.index({ startTime: 1 });

module.exports = mongoose.model('Workshop', workshopSchema);
