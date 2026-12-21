// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { getLatestRegistrations } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @swagger
 * /api/admin/latest-registrations:
 *   get:
 *     summary: Get latest user registrations (8 most recent)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Latest users retrieved
 *       401:
 *         description: Unauthorized
 */
router.get('/latest-registrations', protect, authorize('admin'), getLatestRegistrations);

module.exports = router;
