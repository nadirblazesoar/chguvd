// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { searchExhibitors } = require('../controllers/searchController');

// This is a public route—anyone can search for exhibitors
/**
 * @swagger
 * /api/search/exhibitors:
 *   get:
 *     summary: Search exhibitors
 *     tags: [Search]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         description: Search query
 *     responses:
 *       200:
 *         description: List of exhibitors
 */
router.get('/exhibitors', searchExhibitors);

module.exports = router;