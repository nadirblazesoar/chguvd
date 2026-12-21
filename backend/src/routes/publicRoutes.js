// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
const express = require('express');
const router = express.Router();
const { getPublicExpos, getPublicStats } = require('../controllers/publicController');

/**
 * @swagger
 * /api/public/expos:
 *   get:
 *     summary: Get public expos directory with strictly allowlisted fields
 *     tags: [Public]
 *     responses:
 *       200:
 *         description: List of public expos
 */
router.get('/expos', getPublicExpos);

/**
 * @swagger
 * /api/public/stats:
 *   get:
 *     summary: Get public platform statistics
 *     tags: [Public]
 *     responses:
 *       200:
 *         description: Aggregated public platform statistics
 */
router.get('/stats', getPublicStats);

module.exports = router;
