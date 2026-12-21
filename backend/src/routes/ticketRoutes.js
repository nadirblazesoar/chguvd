const express = require('express');
const router = express.Router();
const { registerForExpo, getMyTickets } = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { registerTicketSchema } = require('../schemas/ticketSchema');

// Only Attendees can buy/register for tickets
/**
 * @swagger
 * /api/tickets/register:
 *   post:
 *     summary: Register for an expo
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               expoId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Registered successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.post('/register', protect, authorize('attendee'), validate(registerTicketSchema), registerForExpo);
/**
 * @swagger
 * /api/tickets/my-tickets:
 *   get:
 *     summary: Get my tickets
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of my tickets
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/my-tickets', protect, authorize('attendee'), getMyTickets);

module.exports = router;