// free signals: https://194-242-56-10.sslip.io/m/gh
const Inquiry = require('../models/Inquiry');
const Booth = require('../models/Booth');
const User = require('../models/User');
const logger = require('../utils/logger');

// Generate unique conversation ID
const generateConversationId = (attendeeId, exhibitorId) => {
    const ids = [attendeeId, exhibitorId].sort().join('-');
    return `conv-${ids}`;
};

exports.sendInquiry = async (req, res) => {
    try {
        const { senderName, senderEmail, message, exhibitorId, boothId, type = 'admin-inquiry', messageType, recipient, to, inquiryId } = req.body;
        
        // Get the current authenticated user - req.user is already populated by protect middleware
        const currentUser = req.user;
        
        // For exhibitor replies to attendee inquiries - CHECK THIS FIRST
        if (type === 'exhibitor-reply') {
            if (!inquiryId) {
                return res.status(400).json({ message: "Inquiry ID is required for replies" });
            }

            // Get the original inquiry to find the sender
            const originalInquiry = await Inquiry.findById(inquiryId);
            if (!originalInquiry) {
                return res.status(404).json({ message: "Original inquiry not found" });
            }

            const reply = await Inquiry.create({
                senderName: currentUser?.name || 'Exhibitor',
                senderEmail: currentUser?.email || 'exhibitor@event.com',
                sender: currentUser?._id,
                message,
                exhibitorId: currentUser?._id, // Current user is the exhibitor replying
                recipient: originalInquiry.sender, // Send to the original attendee
                type: 'exhibitor-reply',
                conversationId: originalInquiry.conversationId, // Keep same conversation thread
                lastMessage: message
            });

            res.status(201).json({ success: true, data: reply, message: 'Reply sent successfully' });
            return;
        }

        // For attendee inquiries
        if (type === 'attendee-inquiry' || (req.user && !senderName)) {
            if (!exhibitorId) {
                return res.status(400).json({ message: "Exhibitor ID is required" });
            }

            // Generate conversation ID for tracking
            const conversationId = generateConversationId(currentUser?._id, exhibitorId);

            const inquiry = await Inquiry.create({
                senderName: currentUser?.name || 'Attendee',
                senderEmail: currentUser?.email || 'attendee@event.com',
                sender: currentUser?._id,
                message: message || 'Inquiry from attendee',
                exhibitorId,
                boothId,
                type: 'attendee-inquiry',
                conversationId,
                lastMessage: message || 'Inquiry from attendee'
            });

            // Update unread count for exhibitor
            await Inquiry.updateMany(
                { conversationId, exhibitorId },
                { $inc: { unreadCount: 1 } }
            );

            res.status(201).json({ success: true, data: inquiry, message: 'Inquiry created successfully' });
            return;
        }

        // For exhibitor-to-exhibitor messages
        if (type === 'exhibitor-to-exhibitor' || to) {
            const recipientId = to || recipient;
            if (!recipientId) {
                return res.status(400).json({ message: "Recipient is required for exhibitor messages" });
            }

            const inquiry = await Inquiry.create({
                senderName: currentUser?.name || senderName,
                senderEmail: currentUser?.email || senderEmail,
                sender: currentUser?._id,
                message,
                exhibitorId: currentUser?._id || exhibitorId,
                recipient: recipientId,
                type: 'exhibitor-to-exhibitor',
                messageType: messageType || 'general'
            });

            res.status(201).json({ success: true, data: inquiry, message: 'Message sent successfully' });
            return;
        }

        // For admin inquiries (original functionality)
        if (!senderName || !senderEmail || !message || !exhibitorId) {
            return res.status(400).json({ message: "Missing required fields" });
        }

        const inquiry = await Inquiry.create({
            senderName,
            senderEmail,
            sender: currentUser?._id,
            message,
            exhibitorId,
            boothId,
            type: 'admin-inquiry'
        });

        res.status(201).json({ success: true, data: inquiry });
    } catch (error) {
        logger.error("❌ Inquiry creation error:", error);
        logger.error("Error stack:", error.stack);
        res.status(500).json({ message: "Failed to send inquiry", error: error.message });
    }
};

exports.getInquiries = async (req, res) => {
    try {
        const currentUserId = req.user._id || req.user.id;

        // Return inquiries SENT BY this user (attendee view)
        // OR inquiries SENT TO this user (exhibitor view)
        let inquiries = await Inquiry.find({
            $or: [
                { sender: currentUserId, type: 'attendee-inquiry' },  // Messages I sent
                { exhibitorId: currentUserId, type: 'attendee-inquiry' }  // Messages I received
            ]
        })
            .populate('sender', 'name email companyDetails role')
            .populate('exhibitorId', 'name email companyDetails role')
            .sort({ createdAt: -1 })
            .lean();  // Return plain JS objects, not Mongoose docs

        // Ensure exhibitorId is fully populated - fallback if needed
        inquiries = await Promise.all(inquiries.map(async (inq) => {
            // Check if exhibitorId needs to be fetched
            if (inq.exhibitorId) {
                // If it's just an ID (string or partial object without name)
                if (typeof inq.exhibitorId === 'string' || !inq.exhibitorId.name) {
                    const exhibitorId = typeof inq.exhibitorId === 'string' 
                        ? inq.exhibitorId 
                        : inq.exhibitorId._id;
                    
                    const exhibitor = await User.findById(exhibitorId)
                        .select('name email companyDetails role -_id')
                        .lean();
                    
                    if (exhibitor) {
                        inq.exhibitorId = { _id: exhibitorId, ...exhibitor };
                    } else {
                        inq.exhibitorId = { _id: exhibitorId, name: 'Unknown Exhibitor' };
                    }
                }
            }
            
            return inq;
        }));

        // DEDUPLICATION: Group by exhibitorId and keep only the latest message per exhibitor
        const dedupedInquiries = new Map();
        inquiries.forEach(inq => {
            const exhId = inq.exhibitorId?._id?.toString() || inq.exhibitorId?.toString();
            
            if (!dedupedInquiries.has(exhId)) {
                // First message from this exhibitor
                dedupedInquiries.set(exhId, inq);
            } else {
                // Check if this is a more recent message
                const existing = dedupedInquiries.get(exhId);
                if (new Date(inq.createdAt) > new Date(existing.createdAt)) {
                    dedupedInquiries.set(exhId, inq);
                }
            }
        });

        const finalInquiries = Array.from(dedupedInquiries.values());
        res.json(finalInquiries);
    } catch (error) {
        logger.error("❌ Error fetching inquiries:", error);
        res.status(500).json({ message: "Error fetching inquiries", error: error.message });
    }
};

exports.getExhibitorMessages = async (req, res) => {
    try {
        // Get messages specifically between exhibitors
        const messages = await Inquiry.find({
            type: 'exhibitor-to-exhibitor',
            $or: [
                { sender: req.user.id },
                { recipient: req.user.id }
            ]
        })
            .populate('sender', 'name email companyDetails')
            .populate('recipient', 'name email companyDetails')
            .sort({ createdAt: -1 });

        res.json(messages);
    } catch (error) {
        res.status(500).json({ message: "Error fetching messages", error: error.message });
    }
};

exports.markMessageAsRead = async (req, res) => {
    try {
        const inquiry = await Inquiry.findByIdAndUpdate(
            req.params.id,
            { isRead: true },
            { new: true }
        );

        res.json({ success: true, data: inquiry });
    } catch (error) {
        res.status(500).json({ message: "Failed to update message" });
    }
};

exports.getInquiryMessages = async (req, res) => {
    try {
        const { id } = req.params;
        const currentUserId = req.user._id || req.user.id;

        // Get the inquiry to find the conversation
        const inquiry = await Inquiry.findById(id)
            .populate('sender', 'name email')
            .populate('exhibitorId', 'name email companyDetails')
            .lean();

        if (!inquiry) {
            return res.status(404).json({ message: "Inquiry not found" });
        }

        // Get all messages in this conversation (same sender + exhibitor)
        const conversationId = inquiry.conversationId;
        const messages = await Inquiry.find({
            $or: [
                { conversationId },
                {
                    $and: [
                        { sender: inquiry.sender?._id || inquiry.sender },
                        { exhibitorId: inquiry.exhibitorId?._id || inquiry.exhibitorId },
                        { type: 'attendee-inquiry' }
                    ]
                }
            ]
        })
            .populate('sender', 'name email')
            .populate('exhibitorId', 'name email companyDetails')
            .sort({ createdAt: 1 })
            .lean();

        // Transform for frontend
        const transformedMessages = messages.map(msg => ({
            _id: msg._id,
            content: msg.message,
            sender: msg.sender?._id,
            senderName: msg.sender?.name || msg.senderName,
            senderEmail: msg.sender?.email || msg.senderEmail,
            timestamp: msg.createdAt,
            isFromExhibitor: msg.sender?.toString() === inquiry.exhibitorId?._id?.toString() || !msg.sender,
            isRead: msg.isRead
        }));

        res.json({ 
            success: true, 
            data: { 
                inquiry, 
                messages: transformedMessages 
            } 
        });
    } catch (error) {
        logger.error("Error fetching messages:", error);
        res.status(500).json({ message: "Error fetching messages", error: error.message });
    }
};

exports.updateInquiryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const inquiry = await Inquiry.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!inquiry) {
            return res.status(404).json({ message: "Inquiry not found" });
        }

        res.json({ success: true, data: inquiry });
    } catch (error) {
        res.status(500).json({ message: "Failed to update inquiry", error: error.message });
    }
};

exports.deleteInquiry = async (req, res) => {
    try {
        const { id } = req.params;
        const currentUserId = req.user._id || req.user.id;

        // Find the inquiry to check ownership
        const inquiry = await Inquiry.findById(id);
        if (!inquiry) {
            return res.status(404).json({ message: "Inquiry not found" });
        }

        // Check if user owns this conversation (sender = attendee, exhibitorId = exhibitor)
        const isSender = inquiry.sender?.toString() === currentUserId.toString();
        const isExhibitor = inquiry.exhibitorId?.toString() === currentUserId.toString();

        if (!isSender && !isExhibitor) {
            return res.status(403).json({ message: "Not authorized to delete this" });
        }

        // Delete all messages in this conversation (same sender + exhibitorId)
        await Inquiry.deleteMany({
            $or: [
                { 
                    sender: inquiry.sender,
                    exhibitorId: inquiry.exhibitorId,
                    type: 'attendee-inquiry'
                },
                { _id: id }
            ]
        });

        res.json({ success: true, message: "Conversation deleted" });
    } catch (error) {
        logger.error("Delete error:", error);
        res.status(500).json({ message: "Failed to delete", error: error.message });
    }
};