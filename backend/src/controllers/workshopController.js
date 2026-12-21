// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const Workshop = require('../models/Workshop');
const Expo = require('../models/Expo');
const logger = require('../utils/logger');

/**
 * @desc    Create a new workshop
 * @route   POST /api/workshops
 */
exports.createWorkshop = async (req, res) => {
    try {
        const { title, description, instructor, startTime, endTime, location, capacity, expoId, category, level, maxAttendees } = req.body;
        
        // Verify expo exists
        const expo = await Expo.findById(expoId);
        if (!expo) {
            return res.status(404).json({ message: "Expo not found" });
        }

        const workshop = new Workshop({
            title,
            description,
            instructor,
            startTime,
            endTime,
            location,
            capacity: capacity || maxAttendees || 50,
            maxAttendees: maxAttendees || capacity || 50,
            expoId,
            category,
            level,
            createdBy: req.user.id
        });

        const savedWorkshop = await workshop.save();
        res.status(201).json({ success: true, data: savedWorkshop, message: 'Workshop created successfully' });
    } catch (error) {
        logger.error("Error creating workshop:", error);
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Get all workshops (public)
 * @route   GET /api/workshops/public
 */
exports.getPublicWorkshops = async (req, res) => {
    try {
        const workshops = await Workshop.find()
            .populate('expoId', 'title date')
            .populate('createdBy', 'name')
            .sort({ startTime: 1 });
        
        res.status(200).json(workshops);
    } catch (error) {
        logger.error("Error fetching public workshops:", error);
        res.status(500).json({ message: "Error fetching workshops", error: error.message });
    }
};

/**
 * @desc    Get workshops for specific expo
 * @route   GET /api/workshops/expo/:expoId
 */
exports.getWorkshopsByExpo = async (req, res) => {
    try {
        const { expoId } = req.params;
        
        const workshops = await Workshop.find({ expoId })
            .populate('expoId', 'title date')
            .populate('registeredAttendees', 'name email')
            .sort({ startTime: 1 });

        res.status(200).json(workshops);
    } catch (error) {
        logger.error("Error fetching workshops:", error);
        res.status(500).json({ message: "Error fetching workshops", error: error.message });
    }
};

/**
 * @desc    Get all workshops for admin
 * @route   GET /api/workshops
 */
exports.getWorkshops = async (req, res) => {
    try {
        let workshops;
        
        if (req.user.role === 'admin') {
            // Get workshops for admin's expos
            const adminExpos = await Expo.find({ admin: req.user.id }).select('_id');
            const expoIds = adminExpos.map(e => e._id);
            workshops = await Workshop.find({ expoId: { $in: expoIds } })
                .populate('expoId', 'title date')
                .sort({ startTime: -1 });
        } else {
            // Get all workshops
            workshops = await Workshop.find()
                .populate('expoId', 'title date')
                .sort({ startTime: -1 });
        }

        res.status(200).json(workshops);
    } catch (error) {
        logger.error("Error fetching workshops:", error);
        res.status(500).json({ message: "Error fetching workshops", error: error.message });
    }
};

/**
 * @desc    Get single workshop
 * @route   GET /api/workshops/:id
 */
exports.getWorkshopById = async (req, res) => {
    try {
        const workshop = await Workshop.findById(req.params.id)
            .populate('expoId')
            .populate('registeredAttendees', 'name email');

        if (!workshop) {
            return res.status(404).json({ message: "Workshop not found" });
        }

        res.status(200).json(workshop);
    } catch (error) {
        logger.error("Error fetching workshop:", error);
        res.status(500).json({ message: "Error fetching workshop", error: error.message });
    }
};

/**
 * @desc    Update workshop
 * @route   PUT /api/workshops/:id
 */
exports.updateWorkshop = async (req, res) => {
    try {
        let workshop = await Workshop.findById(req.params.id);
        
        if (!workshop) {
            return res.status(404).json({ message: "Workshop not found" });
        }

        // Check authorization
        const expo = await Expo.findById(workshop.expoId);
        if (expo.admin.toString() !== req.user.id) {
            return res.status(403).json({ message: "Not authorized to update this workshop" });
        }

        workshop = await Workshop.findByIdAndUpdate(req.params.id, req.body, { new: true })
            .populate('expoId')
            .populate('registeredAttendees', 'name email');

        res.status(200).json({ success: true, data: workshop, message: 'Workshop updated successfully' });
    } catch (error) {
        logger.error("Error updating workshop:", error);
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Delete workshop
 * @route   DELETE /api/workshops/:id
 */
exports.deleteWorkshop = async (req, res) => {
    try {
        const workshop = await Workshop.findById(req.params.id);
        
        if (!workshop) {
            return res.status(404).json({ message: "Workshop not found" });
        }

        // Check authorization
        const expo = await Expo.findById(workshop.expoId);
        if (expo.admin.toString() !== req.user.id) {
            return res.status(403).json({ message: "Not authorized to delete this workshop" });
        }

        await Workshop.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: 'Workshop deleted successfully' });
    } catch (error) {
        logger.error("Error deleting workshop:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Register user for workshop
 * @route   POST /api/workshops/:id/register
 */
exports.registerWorkshop = async (req, res) => {
    try {
        const workshop = await Workshop.findById(req.params.id);
        
        if (!workshop) {
            return res.status(404).json({ message: "Workshop not found" });
        }

        // Check capacity
        if (workshop.registeredAttendees.length >= workshop.maxAttendees) {
            return res.status(400).json({ message: "Workshop is full" });
        }

        // Check if already registered
        if (workshop.registeredAttendees.includes(req.user.id)) {
            return res.status(400).json({ message: "Already registered for this workshop" });
        }

        workshop.registeredAttendees.push(req.user.id);
        await workshop.save();

        // Also update user's registeredWorkshops array
        const User = require('../models/User');
        await User.findByIdAndUpdate(req.user.id, {
            $addToSet: { registeredWorkshops: req.params.id }
        });

        res.status(200).json({ success: true, data: workshop, message: 'Successfully registered for workshop' });
    } catch (error) {
        logger.error("Error registering for workshop:", error);
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Unregister user from workshop
 * @route   POST /api/workshops/:id/unregister
 */
exports.unregisterWorkshop = async (req, res) => {
    try {
        const workshop = await Workshop.findById(req.params.id);
        
        if (!workshop) {
            return res.status(404).json({ message: "Workshop not found" });
        }

        workshop.registeredAttendees = workshop.registeredAttendees.filter(
            id => id.toString() !== req.user.id
        );
        await workshop.save();

        // Also remove from user's registeredWorkshops array
        const User = require('../models/User');
        await User.findByIdAndUpdate(req.user.id, {
            $pull: { registeredWorkshops: req.params.id }
        });

        res.status(200).json({ success: true, data: workshop, message: 'Unregistered from workshop' });
    } catch (error) {
        logger.error("Error unregistering from workshop:", error);
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * @desc    Get workshops user is registered for
 * @route   GET /api/workshops/user/registered
 */
exports.getUserWorkshops = async (req, res) => {
    try {
        const workshops = await Workshop.find({ registeredAttendees: req.user.id })
            .populate('expoId', 'title date')
            .sort({ startTime: 1 });

        res.status(200).json(workshops);
    } catch (error) {
        logger.error("Error fetching user workshops:", error);
        res.status(500).json({ message: "Error fetching workshops", error: error.message });
    }
};
