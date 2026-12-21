const express = require('express');
const router = express.Router();
// Added the missing functions to the import list below
const { 
    createExpo, 
    getExpos,
    getPublicExpos,
    updateExpo, 
    deleteExpo,
    getExpoExhibitors
} = require('../controllers/expoController');

const { getExpoSchedule } = require('../controllers/sessionController');

const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { createExpoSchema, updateExpoSchema } = require('../schemas/expoSchema');

// Async error wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Public endpoint to get all expos (no authentication required)
/**
 * @swagger
 * /api/expos/public:
 *   get:
 *     summary: Get all expos (public)
 *     tags: [Expos]
 *     responses:
 *       200:
 *         description: List of expos
 */
router.get('/public', asyncHandler(getPublicExpos));

// Authenticated endpoint to get all expos
/**
 * @swagger
 * /api/expos:
 *   get:
 *     summary: Get all expos
 *     tags: [Expos]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of expos
 */
router.get('/', protect, getExpos);

// Only Admins can manage the expo lifecycle
/**
 * @swagger
 * /api/expos:
 *   post:
 *     summary: Create a new expo
 *     tags: [Expos]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Expo created
 *       401:
 *         description: Unauthorized
 */
router.post('/', protect, authorize('admin'), validate(createExpoSchema), createExpo);
/**
 * @swagger
 * /api/expos/{id}:
 *   put:
 *     summary: Update an expo
 *     tags: [Expos]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Expo updated
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Expo not found
 */
router.put('/:id', protect, authorize('admin'), validate(updateExpoSchema), updateExpo);
/**
 * @swagger
 * /api/expos/{id}:
 *   delete:
 *     summary: Delete an expo
 *     tags: [Expos]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Expo deleted
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Expo not found
 */
router.delete('/:id', protect, authorize('admin'), asyncHandler(deleteExpo));

// Get expo schedule and exhibitors
router.get('/:expoId/schedule', protect, asyncHandler(getExpoSchedule));
router.get('/:expoId/exhibitors', protect, asyncHandler(getExpoExhibitors));

module.exports = router;