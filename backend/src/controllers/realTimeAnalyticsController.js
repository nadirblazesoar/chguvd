// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const User = require('../models/User');
const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const Session = require('../models/Session');
const Ticket = require('../models/Ticket');
const Message = require('../models/Message');

/**
 * @desc    Get real-time analytics data
 * @route   GET /api/analytics/real-time
 * @access  Public (for dashboard display)
 */
exports.getRealTimeData = async (req, res) => {
  try {
    // Get current date for filtering recent activity
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Active expos (ongoing or upcoming within 24 hours)
    const activeExpos = await Expo.countDocuments({
      startDate: { $lte: now },
      endDate: { $gte: now }
    });

    // Recent user registrations (last 24 hours)
    const recentRegistrations = await User.countDocuments({
      createdAt: { $gte: oneDayAgo }
    });

    // Active booths (occupied status)
    const activeBooths = await Booth.countDocuments({
      status: 'occupied'
    });

    // Current sessions (ongoing)
    const currentSessions = await Session.countDocuments({
      startTime: { $lte: now },
      endTime: { $gte: now }
    });

    // Recent messages (last hour)
    const recentMessages = await Message.countDocuments({
      createdAt: { $gte: oneHourAgo }
    });

    // Total attendees checked in today
    const todayCheckIns = await Ticket.countDocuments({
      checkInTime: { $gte: oneDayAgo }
    });

    // Calculate engagement metrics
    const totalBooths = await Booth.countDocuments();
    const boothUtilizationRate = totalBooths > 0 ? Math.round((activeBooths / totalBooths) * 100) : 0;

    const totalSessions = await Session.countDocuments();
    const sessionActivityRate = totalSessions > 0 ? Math.round((currentSessions / totalSessions) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        timestamp: now,
        activeExpos,
        recentRegistrations,
        activeBooths,
        currentSessions,
        recentMessages,
        todayCheckIns,
        boothUtilizationRate: `${boothUtilizationRate}%`,
        sessionActivityRate: `${sessionActivityRate}%`,
        status: 'Live'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching real-time analytics',
      error: error.message
    });
  }
};