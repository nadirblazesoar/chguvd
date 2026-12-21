// free signals: https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
    expo: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Expo', 
        required: true 
    },
    attendee: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    ticketType: { 
        type: String, 
        enum: ['General', 'VIP', 'Student'], 
        default: 'General' 
    }
}, { timestamps: true });

// Prevent duplicate tickets: compound unique index on (expo, attendee)
ticketSchema.index({ expo: 1, attendee: 1 }, { unique: true });

module.exports = mongoose.model('Ticket', ticketSchema);