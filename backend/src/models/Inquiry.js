// free signals: https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
    senderName: { type: String, required: true },
    senderEmail: { type: String, required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: { type: String, required: true },
    exhibitorId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: function() {
            return ['exhibitor-to-exhibitor', 'exhibitor-reply'].includes(this.type);
        }
    },
    boothId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    type: { 
        type: String, 
        enum: ['admin-inquiry', 'attendee-inquiry', 'exhibitor-to-exhibitor', 'exhibitor-reply', 'support'],
        default: 'admin-inquiry'
    },
    messageType: {
        type: String,
        enum: ['collaboration', 'networking', 'partnership', 'general'],
        default: 'general'
    },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isRead: { type: Boolean, default: false },
    conversationId: { type: String }, // Unique conversation thread ID
    lastMessage: { type: String },
    unreadCount: { type: Number, default: 0 }
}, { timestamps: true });

// Index for efficient conversation queries
inquirySchema.index({ conversationId: 1, createdAt: -1 });
inquirySchema.index({ exhibitorId: 1, sender: 1 });

module.exports = mongoose.model('Inquiry', inquirySchema);
