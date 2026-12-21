// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');
const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const Ticket = require('../models/Ticket');
const logger = require('../utils/logger');

/**
 * @desc    Create a new Expo and auto-generate 50 booths
 * @route   POST /api/expos
 */
exports.createExpo = async (req, res) => {
  try {
    const newExpo = new Expo({ ...req.body, admin: req.user.id });
    const savedExpo = await newExpo.save();


    // Generate 50 default booths linked to this specific Expo using insertMany for performance
    const boothsArray = Array.from({ length: 50 }, (_, i) => ({
      boothNumber: i + 1,
      expoId: savedExpo._id,
      status: 'available',
      companyName: 'Available'
      // Intentionally omitting exhibitor field to avoid null unique constraint issues
    }));

    await Booth.insertMany(boothsArray);

    res.status(201).json(savedExpo);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Fetch all Expos - PUBLIC endpoint (no authentication required)
 * @route   GET /api/expos/public
 */
exports.getPublicExpos = async (req, res) => {
  try {
    const expos = await Expo.find()
      .select('_id title description date location category theme bannerUrl totalBooths')
      .sort({ date: 1 })
      .lean();
    const safeExpos = expos.map(e => ({
      _id: e._id,
      title: e.title,
      description: e.description,
      date: e.date,
      location: e.location,
      category: e.category,
      theme: e.theme,
      bannerUrl: e.bannerUrl || '',
      totalBooths: e.totalBooths ?? 50
    }));
    res.status(200).json(safeExpos);
  } catch (err) {
    logger.error("CRITICAL ERROR in getPublicExpos:", err.message);
    res.status(500).json({ message: "Internal Server Error", error: err.message });
  }
};

/**
 * @desc    Fetch all Expos (all expos for exhibitors, own expos for admins)
 * @route   GET /api/expos
 */
exports.getExpos = async (req, res) => {
  try {
    // Debugging ke liye: Check karo ke user login hai ya nahi
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: "Unauthorized: No token or user ID found" });
    }

    let expos;
    
    // If admin, show only their expos; if exhibitor, show all expos
    if (req.user.role === 'admin') {
      expos = await Expo.find({ admin: req.user.id }).sort({ createdAt: -1 });
    } else {
      // Exhibitors see all expos (not filtered by admin)
      expos = await Expo.find().sort({ createdAt: -1 });
    }
    
    res.status(200).json(expos);
  } catch (err) {
    logger.error("CRITICAL ERROR in getExpos:", err.message);
    res.status(500).json({ message: "Internal Server Error", error: err.message });
  }
};

/**
 * @desc    Get real-time stats for a specific Expo
 * @route   GET /api/expos/stats/:id
 */
exports.getExpoStats = async (req, res) => {
  try {
    const expoId = req.params.id;
    const adminId = req.user.id;

    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    // Aggregate counts for booths and attendees
    const boothCount = await Booth.countDocuments({ expoId: expoId, status: 'approved' });
    const attendeeCount = await Ticket.countDocuments({ expo: expoId });

    res.status(200).json({
      success: true,
      expoId,
      totalExhibitors: boothCount,
      totalAttendees: attendeeCount,
      performanceScore: (attendeeCount / 100) * 5 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Stats calculation error", error: error.message });
  }
};

/**
 * @desc    Update Expo details (admin ownership required)
 * @route   PUT /api/expos/:id
 */
exports.updateExpo = async (req, res) => {
  try {
    const expo = await Expo.findById(req.params.id);
    if (!expo) return res.status(404).json({ message: "Expo not found" });

    // SECURITY: Check if current admin owns this expo - Ownership verification
    if (expo.admin.toString() !== req.user.id) {
      return res.status(403).json({ 
        message: "Action Denied! You can only update your own expos." 
      });
    }

    const updated = await Expo.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Delete Expo and all associated booths/tickets (Cascade Delete)
 * @route   DELETE /api/expos/:id
 */
exports.deleteExpo = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify expo exists before attempting deletion
    const expo = await Expo.findById(id);
    if (!expo) {
      return res.status(404).json({ success: false, message: "Expo not found" });
    }

    // SECURITY: Check if current admin owns this expo - Ownership verification before delete
    if (expo.admin.toString() !== req.user.id) {
      return res.status(403).json({ 
        message: "Action Denied! You can only delete your own expos." 
      });
    }

    // 1. Delete associated booths first
    try {
      const boothsDeleted = await Booth.deleteMany({ expoId: id });
    } catch (boothErr) {
      logger.warn("⚠️ Warning deleting booths:", boothErr.message);
    }

    // 2. Delete associated tickets
    try {
      const ticketsDeleted = await Ticket.deleteMany({ expo: id });
    } catch (ticketErr) {
      logger.warn("⚠️ Warning deleting tickets:", ticketErr.message);
    }

    // 3. Delete the expo itself
    await Expo.findByIdAndDelete(id);

    // 4. Send success response
    return res.status(200).json({ 
      success: true, 
      message: "Expo and all related data deleted successfully" 
    });

  } catch (error) {
    logger.error("❌ CRITICAL DELETE ERROR:", error);
    return res.status(500).json({ 
      success: false, 
      message: "Deletion failed: " + error.message 
    });
  }
};

/**
 * @desc    Get detailed Expo information with floor plan stats
 * @route   GET /api/expos/:id
 */
exports.getExpoById = async (req, res) => {
  try {
    const expo = await Expo.findById(req.params.id).populate('admin', 'name email');
    if (!expo) {
      return res.status(404).json({ success: false, message: "Expo not found" });
    }

    // Get floor plan stats
    const totalBooths = await Booth.countDocuments({ expoId: req.params.id });
    const occupiedBooths = await Booth.countDocuments({ expoId: req.params.id, status: 'occupied' });
    const availableBooths = await Booth.countDocuments({ expoId: req.params.id, status: 'available' });

    res.status(200).json({
      success: true,
      data: {
        ...expo.toObject(),
        floorPlanStats: {
          totalBooths,
          occupiedBooths,
          availableBooths,
          occupancyRate: totalBooths > 0 ? ((occupiedBooths / totalBooths) * 100).toFixed(2) : 0
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update floor plan booth layout
 * @route   PUT /api/expos/:id/floor-plan
 */
exports.updateFloorPlan = async (req, res) => {
  try {
    const { boothLayout } = req.body;
    
    const expo = await Expo.findById(req.params.id);
    if (!expo) {
      return res.status(404).json({ success: false, message: "Expo not found" });
    }

    if (expo.admin.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to update this expo's floor plan" });
    }

    expo.boothLayout = boothLayout;
    await expo.save();

    res.status(200).json({ 
      success: true, 
      message: "Floor plan updated successfully",
      data: expo 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all exhibitors assigned to an expo
 * @route   GET /api/expos/:id/exhibitors
 */
exports.getExpoExhibitors = async (req, res) => {
  try {
    const adminId = req.user.id;
    const expoId = req.params.expoId;

    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }
    if (expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    const exhibitors = await Booth.find({ expoId: expoId, exhibitor: { $ne: null } })
      .populate('exhibitor', 'name email companyDetails')
      .select('boothNumber exhibitor status companyName staffMembers');

    res.status(200).json({ 
      success: true, 
      count: exhibitors.length,
      data: exhibitors 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};