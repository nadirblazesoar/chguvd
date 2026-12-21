// free signals: https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @swagger
 * /admin/analytics:
 *   get:
 *     summary: Get admin analytics and statistics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 engagementRate:
 *                   type: string
 *                   example: "75%"
 *                 totalExhibitors:
 *                   type: integer
 *                   example: 25
 *                 totalExpos:
 *                   type: integer
 *                   example: 5
 *                 totalBooths:
 *                   type: integer
 *                   example: 100
 *                 occupiedBooths:
 *                   type: integer
 *                   example: 75
 *                 status:
 *                   type: string
 *                   example: "Operational"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Analytics Engine Failure"
 *                 error:
 *                   type: string
 */

// Documentation Requirement: Administrative access to reports
router.get('/analytics/admin', protect, authorize('admin'), analyticsController.getAdminStats);
router.get('/analytics/expo/:expoId', protect, authorize('admin'), analyticsController.getExpoAnalytics);
router.get('/analytics/booth-traffic/:expoId', protect, authorize('admin'), analyticsController.getBoothTrafficAnalytics);
router.get('/analytics/session-analytics/:expoId', protect, authorize('admin'), analyticsController.getSessionAnalytics);
router.get('/analytics/workshop-analytics/:expoId', protect, authorize('admin'), analyticsController.getWorkshopAnalytics);
router.get('/real-time', protect, authorize('admin'), analyticsController.getRealTimeData);

module.exports = router;