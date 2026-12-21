// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { 
    bookBooth, 
    getAllBooths, 
    updateBoothStatus, 
    getAdminAnalytics,
    getBoothsByExpo,
    getMyBooth,
    getPendingRequests,
    approveBooth,
    rejectBooth,
    getBoothStaff,
    addBoothStaff,
    deleteBoothStaff,
    updateBoothStaff
} = require('../controllers/boothController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
    bookBoothSchema,
    assignBoothSchema,
    updateBoothStatusSchema,
    addStaffSchema,
    updateStaffSchema
} = require('../schemas/boothSchema');
const Booth = require('../models/Booth');
const User = require('../models/User');
const Expo = require('../models/Expo');

/**
 * @swagger
 * tags:
 *   - name: Booths
 *     description: Booth management and allocation endpoints
 */

// --- Exhibitor Routes ---

/**
 * @swagger
 * /api/booths/book:
 *   post:
 *     summary: Book a new booth
 *     tags: [Booths]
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
 *               boothNumber:
 *                 type: string
 *               companyName:
 *                 type: string
 *     responses:
 *       201:
 *         description: Booth booked successfully
 */
router.post('/book', protect, authorize('exhibitor', 'admin'), validate(bookBoothSchema), bookBooth);

// --- Staff Management Routes (MUST come before /my-booth route) ---

/**
 * @swagger
 * /api/booths/my-booth/staff:
 *   get:
 *     summary: Get staff members for the exhibitor's booth
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of staff members
 */
router.get('/my-booth/staff', protect, authorize('exhibitor', 'admin'), getBoothStaff);

/**
 * @swagger
 * /api/booths/my-booth/staff:
 *   post:
 *     summary: Add a new staff member to the booth
 *     tags: [Booths]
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
 *               email:
 *                 type: string
 *               designation:
 *                 type: string
 *     responses:
 *       201:
 *         description: Staff member added successfully
 */
router.post('/my-booth/staff', protect, authorize('exhibitor', 'admin'), validate(addStaffSchema), addBoothStaff);

/**
 * @swagger
 * /api/booths/my-booth/staff/{staffId}:
 *   delete:
 *     summary: Delete a staff member from the booth
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: staffId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Staff member deleted successfully
 */
router.delete('/my-booth/staff/:staffId', protect, authorize('exhibitor', 'admin'), deleteBoothStaff);

/**
 * @swagger
 * /api/booths/my-booth/staff/{staffId}:
 *   put:
 *     summary: Update a staff member
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: staffId
 *         in: path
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
 *               email:
 *                 type: string
 *               designation:
 *                 type: string
 *     responses:
 *       200:
 *         description: Staff member updated successfully
 */
router.put('/my-booth/staff/:staffId', protect, authorize('exhibitor', 'admin'), validate(updateStaffSchema), updateBoothStaff);

/**
 * @swagger
 * /api/booths/{boothId}/staff:
 *   get:
 *     summary: Get staff members for a specific booth
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: boothId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of staff members
 */
router.get('/:boothId/staff', protect, getBoothStaff);

/**
 * @swagger
 * /api/booths/{boothId}/staff:
 *   post:
 *     summary: Add a new staff member to a specific booth
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: boothId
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
 *               email:
 *                 type: string
 *               designation:
 *                 type: string
 *     responses:
 *       201:
 *         description: Staff member added successfully
 */
router.post('/:boothId/staff', protect, validate(addStaffSchema), addBoothStaff);

/**
 * @swagger
 * /api/booths/{boothId}/staff/{staffId}:
 *   put:
 *     summary: Update a staff member
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: boothId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: staffId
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
 *               email:
 *                 type: string
 *               designation:
 *                 type: string
 *     responses:
 *       200:
 *         description: Staff member updated successfully
 */
router.put('/:boothId/staff/:staffId', protect, validate(updateStaffSchema), updateBoothStaff);

/**
 * @swagger
 * /api/booths/{boothId}/staff/{staffId}:
 *   delete:
 *     summary: Delete a staff member from a specific booth
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: boothId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: staffId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Staff member deleted successfully
 */
router.delete('/:boothId/staff/:staffId', protect, deleteBoothStaff);

/**
 * @swagger
 * /api/booths/my-booth:
 *   get:
 *     summary: Get the logged-in exhibitor's booth assignment
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Exhibitor's booth assignment details
 */
router.get('/my-booth', protect, authorize('exhibitor', 'admin'), getMyBooth);

/**
 * @swagger
 * /api/booths:
 *   get:
 *     summary: Get all booths (filtered by expo if expoId provided)
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: expoId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of booths
 */
router.get('/', protect, async (req, res) => {
    try {
        const { expoId } = req.query;
        let query = {};
        
        // Filter by expo if provided
        if (expoId) {
            query.expoId = expoId;
        }
        
        const booths = await Booth.find(query).populate('exhibitor', 'name email');
        res.json(booths);
    } catch (error) {
        res.status(500).json({ success: false, message: "Error fetching booths", error: error.message });
    }
});

// --- Admin Routes ---

/**
 * @swagger
 * /api/booths/admin/pending:
 *   get:
 *     summary: Get all pending booth requests
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of pending booth requests
 */
router.get('/admin/pending', protect, authorize('admin'), getPendingRequests);

/**
 * @swagger
 * /api/booths/admin/all:
 *   get:
 *     summary: Get all booth requests
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all booth applications
 */
router.get('/admin/all', protect, authorize('admin'), getAllBooths);

/**
 * @swagger
 * /api/booths/analytics:
 *   get:
 *     summary: Get booth occupancy analytics
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics data retrieved successfully
 */
router.get('/analytics', protect, authorize('admin'), getAdminAnalytics);

/**
 * @swagger
 * /api/booths/expo/{expoId}:
 *   get:
 *     summary: Get all booths for a specific expo
 *     tags: [Booths]
 *     parameters:
 *       - in: path
 *         name: expoId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of booths for the expo
 */
router.get('/expo/:expoId', protect, authorize('admin', 'exhibitor'), getBoothsByExpo);

/**
 * @swagger
 * /api/booths/{id}/status:
 *   put:
 *     summary: Approve or Reject a booth
 *     tags: [Booths]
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
 *                 enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: Booth status updated successfully
 */
router.put('/:id/status', protect, authorize('admin'), validate(updateBoothStatusSchema), updateBoothStatus);

/**
 * @swagger
 * /api/booths/assign-booth:
 *   put:
 *     summary: Admin assigns a specific booth to an exhibitor
 *     tags: [Booths]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - boothId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: ID of the Exhibitor user
 *               boothId:
 *                 type: string
 *                 description: ID of the vacant Booth record
 *     responses:
 *       200:
 *         description: Booth assigned successfully
 *       404:
 *         description: Booth or User not found
 */
/**
 * @swagger
 * /api/booths/{id}/approve:
 *   put:
 *     summary: Admin approves a pending booth request
 *     tags: [Booths]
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
 *         description: Booth approved successfully
 */
router.put('/:id/approve', protect, authorize('admin'), approveBooth);

/**
 * @swagger
 * /api/booths/{id}/reject:
 *   put:
 *     summary: Admin rejects a pending booth request
 *     tags: [Booths]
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
 *         description: Booth rejected and marked as available
 */
router.put('/:id/reject', protect, authorize('admin'), rejectBooth);

router.put('/assign-booth', protect, authorize('admin'), validate(assignBoothSchema), async (req, res) => {
    try {
        const { userId, boothId } = req.body;

        const boothExists = await Booth.findById(boothId);
        if (!boothExists) {
            return res.status(404).json({ success: false, message: "Booth record not found" });
        }

        // SECURITY: Verify that the booth belongs to an expo owned by the requesting admin
        if (req.user) {
            const adminId = (req.user.id || req.user._id)?.toString();
            const expoId = boothExists.expoId?._id || boothExists.expoId;
            const expo = expoId ? await Expo.findById(expoId) : null;
            if (!expo || (expo.admin?._id || expo.admin)?.toString() !== adminId) {
                return res.status(403).json({ 
                    success: false, 
                    message: "Access denied: This booth does not belong to your expos" 
                });
            }
        
        }

        const exhibitorUser = await User.findById(userId);
        if (!exhibitorUser) {
            return res.status(404).json({ success: false, message: "Exhibitor user not found" });
        }

        // If target booth already has a different exhibitor, return 409
        if (boothExists.exhibitor && boothExists.exhibitor.toString() !== userId.toString()) {
            return res.status(409).json({ 
                success: false, 
                message: "Booth is already assigned to another exhibitor" 
            });
        }

        // If exhibitor already owns another booth, return 409. Same-booth reassignment allowed.
        const existingBooth = await Booth.findOne({ 
            exhibitor: userId, 
            _id: { $ne: boothId } 
        });
        if (existingBooth) {
            return res.status(409).json({ 
                success: false, 
                message: "Exhibitor already owns another booth" 
            });
        }

        // Conditional atomic update so a concurrent claim cannot overwrite the guard
        const updatedBooth = await Booth.findOneAndUpdate(
            { 
                _id: boothId, 
                $or: [{ exhibitor: null }, { exhibitor: { $exists: false } }, { exhibitor: userId }] 
            }, 
            { 
                exhibitor: userId, 
                companyName: exhibitorUser.name || exhibitorUser.username,
                companyLogo: exhibitorUser.companyDetails?.logoUrl || "",
                status: 'approved' 
            }, 
            { new: true }
        ).populate('exhibitor', 'name email');

        if (!updatedBooth) {
            return res.status(409).json({ 
                success: false, 
                message: "Booth is already assigned to another exhibitor" 
            });
        }

        await User.findByIdAndUpdate(userId, { boothId: boothId });

        res.json({ 
            success: true, 
            message: "Booth assigned successfully", 
            data: updatedBooth 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: "Internal server error during assignment", 
            error: error.message 
        });
    }
});

module.exports = router;
