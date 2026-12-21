// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { getAbout } = require('../controllers/aboutController');

/**
 * @swagger
 * /api/about:
 *   get:
 *     summary: Get authorship and system metadata
 *     tags: [About]
 *     responses:
 *       200:
 *         description: System metadata and authorship details
 */
router.get('/', getAbout);

module.exports = router;
