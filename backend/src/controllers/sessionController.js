// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const Session = require('../models/Session');
const Expo = require('../models/Expo');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * @desc    Get all sessions (public - no authentication required)
 * @route   GET /api/sessions
 */
exports.getAllSessions = async (req, res) => {
  try {
    const sessions = await Session.find()
      .populate('expoId', 'name description date')
      .sort({ startTime: 1 });
    const sessionIds = sessions.map(session => session._id);
    const registrations = sessionIds.length
      ? await User.aggregate([
          { $match: { registeredSessions: { $in: sessionIds } } },
          { $unwind: '$registeredSessions' },
          { $match: { registeredSessions: { $in: sessionIds } } },
          { $group: { _id: '$registeredSessions', registeredCount: { $sum: 1 } } }
        ])
      : [];
    const registrationCounts = new Map(registrations.map(item => [String(item._id), item.registeredCount]));
    res.status(200).json(sessions.map(session => ({
      ...session.toObject(),
      capacity: session.capacity || 50,
      registeredCount: registrationCounts.get(String(session._id)) || 0
    })));
  } catch (error) {
    logger.error("Error fetching all sessions:", error);
    res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};

/**
 * @desc    Create a new session/schedule event
 * @route   POST /api/sessions
 */
exports.createSession = async (req, res) => {
  try {
    const { expoId, title, speaker, location, description, startTime, endTime, capacity } = req.body;

    // Validate required fields
    if (!expoId || !title || !speaker || !location || !startTime || !endTime) {
      return res.status(400).json({ 
        success: false, 
        message: "All fields are required" 
      });
    }

    // Verify expo exists
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: "Expo not found" });
    }

    // Security: Verify user owns the expo
    if (expo.admin.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to create sessions for this expo" });
    }

    const session = await Session.create({
      expoId,
      title,
      speaker,
      location,
      description,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      ...(capacity !== undefined && { capacity })
    });

    res.status(201).json({ 
      success: true, 
      message: "Session created successfully",
      data: session 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Error creating session", 
      error: error.message 
    });
  }
};

/**
 * @desc    Get schedule for specific expo (sorted by time)
 * @route   GET /api/expos/:expoId/schedule
 */
exports.getExpoSchedule = async (req, res) => {
  try {
    const sessions = await Session.find({ expoId: req.params.expoId })
      .sort({ startTime: 1 })
      .populate('expoId', 'title date');

    if (!sessions || sessions.length === 0) {
      return res.status(200).json({ 
        success: true, 
        message: "No sessions scheduled yet",
        data: [] 
      });
    }

    res.status(200).json({ 
      success: true, 
      count: sessions.length,
      data: sessions 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Error fetching schedule", 
      error: error.message 
    });
  }
};

/**
 * @desc    Get single session details
 * @route   GET /api/sessions/:id
 */
exports.getSessionById = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('expoId', 'title date location');

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    res.status(200).json({ success: true, data: session });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update session details (admin only)
 * @route   PUT /api/sessions/:id
 */
exports.updateSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    // Verify ownership
    const expo = await Expo.findById(session.expoId);
    if (expo.admin.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to update this session" });
    }

    // Explicit allowlist: only allow user-editable fields, forbid mutating expoId or _id
    const allowedFields = ['title', 'speaker', 'location', 'description', 'startTime', 'endTime', 'capacity'];
    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const updated = await Session.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true, runValidators: true }
    );

    res.status(200).json({ 
      success: true, 
      message: "Session updated successfully",
      data: updated 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete session
 * @route   DELETE /api/sessions/:id
 */
exports.deleteSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    // Verify ownership
    const expo = await Expo.findById(session.expoId);
    if (expo.admin.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to delete this session" });
    }

    await Session.findByIdAndDelete(req.params.id);

    res.status(200).json({ 
      success: true, 
      message: "Session deleted successfully" 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all sessions for a specific day
 * @route   GET /api/expos/:expoId/schedule/day/:date
 */
exports.getScheduleByDate = async (req, res) => {
  try {
    const { date } = req.params;
    const expoId = req.params.expoId || req.query.expoId;
    
    if (!expoId) {
      return res.status(400).json({ success: false, message: "expoId is required" });
    }
    
    // Parse date and get start and end of day
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const sessions = await Session.find({
      expoId,
      startTime: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ startTime: 1 });

    res.status(200).json({ 
      success: true, 
      count: sessions.length,
      data: sessions 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};