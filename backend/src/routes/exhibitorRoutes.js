// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { getExhibitors } = require('../controllers/exhibitorController');
const { protect } = require('../middleware/authMiddleware');

/**
 * @swagger
 * /api/exhibitors:
 *   get:
 *     summary: Get directory-safe list of exhibitors
 *     tags: [Exhibitors]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of exhibitors
 *       401:
 *         description: Unauthorized
 */
router.get('/', protect, getExhibitors);

module.exports = router;
