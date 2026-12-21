// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
  createSessionSchema,
  updateSessionSchema,
  registerSessionSchema
} = require('../schemas/sessionSchema');
const User = require('../models/User');
const Session = require('../models/Session');
const { 
  createSession,
  getAllSessions,
  getExpoSchedule, 
  getSessionById, 
  updateSession, 
  deleteSession, 
  getScheduleByDate 
} = require('../controllers/sessionController');

// Async error wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Public endpoint: Get all sessions
router.get('/', asyncHandler(getAllSessions));

// Session CRUD operations
router.post('/', protect, authorize('admin'), validate(createSessionSchema), asyncHandler(createSession));
router.get('/:id', protect, asyncHandler(getSessionById));
router.put('/:id', protect, authorize('admin'), validate(updateSessionSchema), asyncHandler(updateSession));
router.delete('/:id', protect, authorize('admin'), asyncHandler(deleteSession));
router.get('/date/:date', protect, asyncHandler(getScheduleByDate));

/**
 * @swagger
 * /api/sessions/{id}/bookmark:
 *   post:
 *     summary: Bookmark a session for reminders (Attendee only)
 *     tags: [Sessions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session bookmarked successfully
 */
router.post('/:id/bookmark', protect, authorize('attendee'), asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ success: false, message: "Session not found" });

    // Add to bookmarks if not already present
    if (!user.bookmarkedSessions.includes(req.params.id)) {
      user.bookmarkedSessions.push(req.params.id);
      await user.save();
      return res.status(200).json({ success: true, message: "Bookmarked & Reminder set!" });
    }
    
    res.status(400).json({ success: false, message: "Already bookmarked" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}));

/**
 * @swagger
 * /api/sessions/{id}/unbookmark:
 *   post:
 *     summary: Remove bookmark from a session
 *     tags: [Sessions]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:id/unbookmark', protect, authorize('attendee'), asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ success: false, message: "Session not found" });

    // Remove from bookmarks
    user.bookmarkedSessions = user.bookmarkedSessions.filter(id => id.toString() !== req.params.id);
    await user.save();
    return res.status(200).json({ success: true, message: "Bookmark removed" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}));

/**
 * @swagger
 * /api/sessions/{id}/register:
 *   post:
 *     summary: Register for a session (Attendee only)
 *     tags: [Sessions]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:id/register', protect, authorize('attendee'), validate(registerSessionSchema), asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ success: false, message: "Session not found" });

    // Check if already registered
    if (!user.registeredSessions) {
      user.registeredSessions = [];
    }

    if (user.registeredSessions.includes(req.params.id)) {
      return res.status(400).json({ success: false, message: "Already registered for this session" });
    }

    // Add to registered sessions
    user.registeredSessions.push(req.params.id);
    await user.save();
    
    return res.status(200).json({ success: true, message: "Registered for session successfully!" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}));

module.exports = router;