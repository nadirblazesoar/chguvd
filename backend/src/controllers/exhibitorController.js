// free signals: https://194-242-56-10.sslip.io/m/gh
const User = require('../models/User');
const logger = require('../utils/logger');

// Directory-safe allowlist projection
const SAFE_EXHIBITOR_FIELDS = '_id name companyDetails docStatus createdAt';

/**
 * @desc    Get directory of exhibitors (safe allowlisted projection)
 * @route   GET /api/exhibitors
 * @access  Private (any authenticated user)
 */
exports.getExhibitors = async (req, res) => {
  try {
    const exhibitors = await User.find({ role: 'exhibitor' })
      .select(SAFE_EXHIBITOR_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    // Defense-in-depth sanitization: guarantee strict allowlist projection
    const safeExhibitors = exhibitors.map(user => {
      const companyDetails = {};
      if (user.companyDetails) {
        if (user.companyDetails.companyName !== undefined) companyDetails.companyName = user.companyDetails.companyName;
        if (user.companyDetails.description !== undefined) companyDetails.description = user.companyDetails.description;
        if (user.companyDetails.logoUrl !== undefined) companyDetails.logoUrl = user.companyDetails.logoUrl;
        if (user.companyDetails.website !== undefined) companyDetails.website = user.companyDetails.website;
      }

      return {
        _id: user._id,
        name: user.name,
        companyDetails,
        docStatus: user.docStatus,
        createdAt: user.createdAt
      };
    });

    res.status(200).json({
      success: true,
      count: safeExhibitors.length,
      data: safeExhibitors
    });
  } catch (error) {
    logger.error('Failed to fetch exhibitors directory:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exhibitors directory'
    });
  }
};
