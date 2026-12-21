// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const Ticket = require('../models/Ticket');
const Expo = require('../models/Expo');

exports.registerForExpo = async (req, res) => {
    try {
        const { expoId, ticketType } = req.body;

        if (!expoId) {
            return res.status(404).json({ success: false, message: "Expo not found" });
        }

        // Verify the expo exists before creating a ticket
        let expo = null;
        try {
            expo = await Expo.findById(expoId);
        } catch (err) {
            if (err.name === 'CastError') {
                return res.status(404).json({ success: false, message: "Expo not found" });
            }
            throw err;
        }

        if (!expo) {
            return res.status(404).json({ success: false, message: "Expo not found" });
        }

        const attendeeId = req.user?.id || req.user?._id;

        // Prevent duplicate tickets: check if attendee already has a ticket for this expo
        const existingTicket = await Ticket.findOne({
            expo: expoId,
            attendee: attendeeId
        });

        if (existingTicket) {
            return res.status(409).json({ 
                success: false, 
                message: "You already hold a ticket for this expo" 
            });
        }

        const ticket = await Ticket.create({
            expo: expoId,
            attendee: attendeeId,
            ticketType
        });

        res.status(201).json({ success: true, message: "Ticket booked!", data: ticket });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ 
                success: false, 
                message: "You already hold a ticket for this expo" 
            });
        }
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// User can see their own tickets
exports.getMyTickets = async (req, res) => {
    try {
        const tickets = await Ticket.find({ attendee: req.user.id }).populate('expo', 'title location date');
        res.json(tickets);
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};