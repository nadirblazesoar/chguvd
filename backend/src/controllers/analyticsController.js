// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const User = require('../models/User');
const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const Session = require('../models/Session');
const Workshop = require('../models/Workshop');
const Ticket = require('../models/Ticket');
const Message = require('../models/Message');

/**
 * @desc    Get comprehensive admin dashboard statistics
 * @route   GET /api/analytics/admin
 */
// Adding real-time analytics to existing admin stats
const getRealTimeStats = async (expoId) => {
  const boothTraffic = await Booth.aggregate([
    { $match: { expoId } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  const sessionEngagement = await Session.aggregate([
    { $match: { expoId } },
    { $group: { _id: '$title' } }
  ]);

  return { boothTraffic, sessionEngagement };
};

exports.getAdminStats = async (req, res) => {
  try {
    const adminId = req.user.id;

    // SECURITY: Count only the current admin's expos
    const totalExpos = await Expo.countDocuments({ admin: adminId });
    
    // Get admin's expos IDs
    const myExpos = await Expo.find({ admin: adminId }).select('_id');
    const myExpoIds = myExpos.map(e => e._id);

    // Booth statistics
    const totalBooths = await Booth.countDocuments({ expoId: { $in: myExpoIds } });
    const occupiedBooths = await Booth.countDocuments({ 
      expoId: { $in: myExpoIds }, 
      status: 'occupied' 
    });
    const approvedBooths = await Booth.countDocuments({
      expoId: { $in: myExpoIds },
      status: 'approved'
    });

    // Calculate rates
    const engagementRate = totalBooths > 0 ? Math.round((occupiedBooths / totalBooths) * 100) : 0;
    const occupancyRate = totalBooths > 0 ? ((occupiedBooths / totalBooths) * 100).toFixed(2) : 0;

    const realTimeStats = await Promise.all(myExpoIds.map(getRealTimeStats));

    res.status(200).json({
      success: true,
      data: {
        engagementRate: `${engagementRate}%`,
        occupancyRate: `${occupancyRate}%`,
        totalExpos,
        totalBooths,
        occupiedBooths,
        approvedBooths,
        availableBooths: totalBooths - occupiedBooths,
        status: "Operational",
        realTimeStats
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Analytics Engine Failure", 
      error: error.message 
    });
  }
};

/**
 * @desc    Get exhibitor engagement report - FILTERED BY ADMIN OWNERSHIP
 * @route   GET /api/analytics/exhibitor-engagement/:expoId
 */
exports.getExhibitorEngagement = async (req, res) => {
  try {
    const { expoId } = req.params;
    const adminId = req.user.id;

    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    const exhibitors = await Booth.find({ 
      expoId,
      exhibitor: { $ne: null }
    })
      .populate('exhibitor', 'name email companyDetails contactInfo')
      .select('boothNumber exhibitor status staffMembers');

    // Calculate engagement metrics per exhibitor
    const engagementData = exhibitors.map(booth => ({
      exhibitorId: booth.exhibitor._id,
      name: booth.exhibitor.name,
      company: booth.exhibitor.companyDetails?.companyName || 'N/A',
      boothNumber: booth.boothNumber,
      staffCount: booth.staffMembers?.length || 0,
      status: booth.status,
      contact: booth.exhibitor.contactInfo?.phone || 'N/A'
    }));

    res.status(200).json({
      success: true,
      count: engagementData.length,
      data: engagementData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get expo-specific analytics - FILTERED BY ADMIN OWNERSHIP
 * @route   GET /api/analytics/expo/:expoId
 */
exports.getExpoAnalytics = async (req, res) => {
  try {
    const { expoId } = req.params;
    const adminId = req.user.id;

    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    // SECURITY: Verify that the expo belongs to the current admin
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    const totalBooths = await Booth.countDocuments({ expoId });
    const occupiedBooths = await Booth.countDocuments({ expoId, status: 'occupied' });
    const approvedBooths = await Booth.countDocuments({ expoId, status: 'approved' });
    const pendingBooths = await Booth.countDocuments({ expoId, status: 'pending' });

    const sessions = await Session.countDocuments({ expoId });
    const registrations = await Ticket.countDocuments({ expoId });
    const exhibitors = await Booth.countDocuments({ expoId, exhibitor: { $ne: null } });

    const conversionRate = totalBooths > 0 ? ((occupiedBooths / totalBooths) * 100).toFixed(1) : 0;
    const occupancyRate = totalBooths > 0 ? ((occupiedBooths / totalBooths) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      data: {
        expoTitle: expo.title,
        boothAnalytics: {
          occupied: occupiedBooths,
          total: totalBooths,
          available: totalBooths - occupiedBooths,
          conversionRate: `${conversionRate}%`
        },
        exhibitorAnalytics: {
          total: exhibitors,
          registered: approvedBooths,
          pending: pendingBooths
        },
        sessionAnalytics: {
          totalSessions: sessions,
          registrations: registrations
        },
        occupancyRate: `${occupancyRate}%`
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get booth traffic analytics for an expo - FILTERED BY ADMIN OWNERSHIP
 * @route   GET /api/analytics/booth-traffic/:expoId
 */
exports.getBoothTrafficAnalytics = async (req, res) => {
  try {
    const { expoId } = req.params;
    const adminId = req.user.id;

    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    const booths = await Booth.find({ expoId })
      .select('_id boothNumber status exhibitor staffMembers')
      .populate('exhibitor', 'name email companyDetails');

    // Filter only occupied/approved booths with exhibitors
    const trafficData = booths
      .filter(booth => booth.exhibitor) // Only show booths with exhibitors
      .map(booth => ({
        _id: booth._id,
        boothNumber: booth.boothNumber,
        exhibitorName: booth.exhibitor?.name || 'N/A',
        companyName: booth.exhibitor?.companyDetails?.companyName || 'N/A',
        email: booth.exhibitor?.email || 'N/A',
        status: booth.status,
        occupancyStatus: booth.status === 'occupied' ? 'Active' : booth.status === 'approved' ? 'Approved' : 'Inactive',
        staffCount: booth.staffMembers?.length || 0
      }));

    res.status(200).json({
      success: true,
      count: trafficData.length,
      data: trafficData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get session analytics for an expo - FILTERED BY ADMIN OWNERSHIP
 * @route   GET /api/analytics/session-analytics/:expoId
 */
exports.getSessionAnalytics = async (req, res) => {
  try {
    const { expoId } = req.params;
    const adminId = req.user.id;

    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    const sessions = await Session.find({ expoId })
      .select('title startTime endTime attendeeCount')
      .sort({ startTime: 1 });

    const sessionData = sessions.map(session => ({
      title: session.title,
      startTime: session.startTime,
      endTime: session.endTime,
      attendeeCount: session.attendeeCount || 0,
      popularity: session.attendeeCount > 50 ? 'High' : session.attendeeCount > 20 ? 'Medium' : 'Low'
    }));

    res.status(200).json({
      success: true,
      data: sessionData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get workshop analytics for a specific expo
 * @route   GET /api/analytics/workshop-analytics/:expoId
 * @access  Private (Admin only)
 */
exports.getWorkshopAnalytics = async (req, res) => {
  try {
    const { expoId } = req.params;
    const adminId = req.user.id;

    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    const workshops = await Workshop.find({ expoId })
      .select('title description startTime endTime registeredAttendees category instructor location capacity')
      .sort({ startTime: 1 });

    const workshopData = workshops.map(workshop => ({
      title: workshop.title,
      description: workshop.description,
      category: workshop.category,
      instructor: workshop.instructor,
      location: workshop.location,
      startTime: workshop.startTime,
      endTime: workshop.endTime,
      attendeeCount: workshop.registeredAttendees.length,
      capacity: workshop.capacity,
      popularity: workshop.registeredAttendees.length > workshop.capacity * 0.8 ? 'High' : 
                 workshop.registeredAttendees.length > workshop.capacity * 0.5 ? 'Medium' : 'Low'
    }));

    res.status(200).json({
      success: true,
      data: workshopData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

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