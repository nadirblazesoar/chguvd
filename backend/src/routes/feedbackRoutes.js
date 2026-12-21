// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback'); // You'll need to create this simple model
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { feedbackSchema } = require('../schemas/feedbackSchema');

/**
 * @swagger
 * /api/feedback:
 *   post:
 *     summary: Submit feedback or report an issue
 *     tags: [Support]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               subject:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Feedback received
 */
router.post('/', protect, validate(feedbackSchema), async (req, res) => {
    try {
        // Explicitly strip privileged fields to prevent identity spoofing or parameter injection
        delete req.body.user;
        delete req.body._id;
        delete req.body.role;
        delete req.body.isAdmin;

        // Allowlist user-editable fields: subject, message (with fallback from comment)
        const { subject, message, comment } = req.body;
        const finalMessage = message || comment;
        const finalSubject = subject || (comment ? 'System Feedback' : undefined);

        if (!finalSubject || !finalMessage) {
            return res.status(400).json({
                success: false,
                message: 'Subject and message are required'
            });
        }

        const feedback = await Feedback.create({
            user: req.user._id || req.user.id,
            subject: finalSubject,
            message: finalMessage
        });

        res.status(201).json(feedback);
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to submit feedback',
            error: error.message
        });
    }
});

module.exports = router;