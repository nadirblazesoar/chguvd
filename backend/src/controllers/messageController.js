// free signals: https://194-242-56-10.sslip.io/m/gh
const Message = require('../models/Message');

exports.sendMessage = async (req, res) => {
    try {
        const { receiverId, subject, content } = req.body;
        const msg = await Message.create({
            sender: req.user.id,
            receiver: receiverId || null, // null means it's sent to the organizer
            subject,
            content
        });
        res.status(201).json({ success: true, data: msg });
    } catch (error) {
        res.status(500).json({ message: "Message failed" });
    }
};

exports.getMessages = async (req, res) => {
    try {
        const queryConditions = [
            { sender: req.user.id },
            { receiver: req.user.id }
        ];

        // When user is admin, include messages sent to the organizer (receiver: null)
        if (req.user && req.user.role === 'admin') {
            queryConditions.push({ receiver: null });
        }

        // Find messages where the user is either the sender, the receiver, or (for admin) the organizer
        const msgs = await Message.find({
            $or: queryConditions
        }).populate('sender receiver', 'name email');
        res.json(msgs);
    } catch (error) {
        res.status(500).json({ message: "Error fetching messages" });
    }
};
