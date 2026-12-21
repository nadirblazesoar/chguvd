// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { sendInquiry, getInquiries, getInquiryMessages, updateInquiryStatus, getExhibitorMessages, markMessageAsRead, deleteInquiry } = require('../controllers/inquiryController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { sendInquirySchema, updateInquiryStatusSchema } = require('../schemas/inquirySchema');
const logger = require('../utils/logger');

/**
 * @swagger
 * /api/inquiries:
 *   post:
 *     summary: Send an inquiry to an exhibitor or admin
 *     tags: [Inquiries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               senderName:
 *                 type: string
 *               senderEmail:
 *                 type: string
 *               message:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [admin-inquiry, exhibitor-to-exhibitor, support]
 *               to:
 *                 type: string
 *                 description: Recipient user ID (for exhibitor-to-exhibitor)
 *     responses:
 *       201:
 *         description: Inquiry sent successfully
 *       400:
 *         description: Missing required fields
 */
router.post('/', protect, validate(sendInquirySchema), sendInquiry);

/**
 * @swagger
 * /api/inquiries:
 *   get:
 *     summary: Get all inquiries and messages for the user
 *     tags: [Inquiries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of inquiries
 *       401:
 *         description: Unauthorized
 */
router.get('/', protect, getInquiries);

/**
 * Get messages for a specific inquiry
 */
router.get('/:id/messages', protect, getInquiryMessages);

/**
 * Get exhibitor-to-exhibitor messages
 */
router.get('/messages/exhibitors', protect, getExhibitorMessages);

/**
 * Mark message as read
 */
router.put('/:id/read', protect, markMessageAsRead);

/**
 * @swagger
 * /api/inquiries/{id}:
 *   put:
 *     summary: Update inquiry status
 *     tags: [Inquiries]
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
 *               status:
 *                 type: string
 *                 enum: [open, resolved]
 *     responses:
 *       200:
 *         description: Inquiry updated
 *       404:
 *         description: Inquiry not found
 */
router.put('/:id', protect, validate(updateInquiryStatusSchema), updateInquiryStatus);

/**
 * Delete a conversation/inquiry
 */
router.delete('/:id', protect, deleteInquiry);

/**
 * DEBUG: Get all inquiries (admin only)
 */
router.get('/debug/all', protect, authorize('admin'), async (req, res) => {
    try {
        const allInquiries = await require('../models/Inquiry').find()
            .populate('sender', 'name email _id role')
            .populate('exhibitorId', 'name email _id role')
            .lean();
        
        res.json({ 
            totalInquiries: allInquiries.length, 
            inquiries: allInquiries.map(inq => ({
                _id: inq._id,
                sender: { id: inq.sender?._id, name: inq.sender?.name },
                exhibitorId: { id: inq.exhibitorId?._id, name: inq.exhibitorId?.name },
                type: inq.type,
                message: inq.message.substring(0, 30)
            }))
        });
    } catch (error) {
        logger.error('Debug error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;