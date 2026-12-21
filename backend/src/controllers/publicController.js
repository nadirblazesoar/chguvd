// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const User = require('../models/User');
const logger = require('../utils/logger');

// Strict field allowlist ONLY
const SAFE_EXPO_FIELDS = '_id title description date location category theme bannerUrl totalBooths';

/**
 * @desc    Fetch public directory of expos (strictly allowlisted fields only)
 * @route   GET /api/public/expos
 * @access  Public (no authentication required)
 */
exports.getPublicExpos = async (req, res) => {
  try {
    const expos = await Expo.find()
      .select(SAFE_EXPO_FIELDS)
      .sort({ date: 1 })
      .lean();

    // Defense-in-depth sanitization: guarantee strict allowlist projection
    const safeExpos = expos.map(expo => ({
      _id: expo._id,
      title: expo.title,
      description: expo.description,
      date: expo.date,
      location: expo.location,
      category: expo.category,
      theme: expo.theme,
      bannerUrl: expo.bannerUrl || '',
      totalBooths: expo.totalBooths ?? 50
    }));

    res.status(200).json({
      success: true,
      count: safeExpos.length,
      data: safeExpos
    });
  } catch (error) {
    logger.error('Failed to fetch public expos directory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch public expos directory'
    });
  }
};

/**
 * @desc    Fetch public aggregated statistics for landing & exploration
 * @route   GET /api/public/stats
 * @access  Public (no authentication required)
 */
exports.getPublicStats = async (req, res) => {
  try {
    const totalExpos = await Expo.countDocuments();
    
    // Sum totalBooths from expos or count registered booth documents
    const totalBoothsCount = await Booth.countDocuments();
    const exposBoothSum = await Expo.aggregate([
      { $group: { _id: null, sum: { $sum: '$totalBooths' } } }
    ]);
    const totalBooths = (exposBoothSum[0]?.sum) || (totalBoothsCount > 0 ? totalBoothsCount : 0);

    const industryPartners = await User.countDocuments({ role: 'exhibitor' });

    res.status(200).json({
      success: true,
      data: {
        totalExpos,
        totalBooths,
        industryPartners
      }
    });
  } catch (error) {
    logger.error('Failed to fetch public stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch public stats'
    });
  }
};
