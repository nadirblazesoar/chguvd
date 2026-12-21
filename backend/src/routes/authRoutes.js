// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware'); // New: Multer configuration
const { 
    registerUser, 
    loginUser, 
    updateProfile, 
    forgotPassword, 
    resetPassword,
    uploadLogo,
    getUsers,
    getLatestRegistrations,
    verifyDocuments,
    rejectDocuments,
    getRegistryLogs
} = require('../controllers/authController');

const { protect, authorize } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { forgotPasswordSchema, resetPasswordSchema, updateProfileSchema } = require('../schemas/authSchema');

// --- Public Routes ---
/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 6
 *               role:
 *                 type: string
 *                 enum: [admin, exhibitor, attendee]
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Bad request
 */
router.post('/register', authLimiter, registerUser);
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Unauthorized
 */
router.post('/login', authLimiter, loginUser);
/**
 * @swagger
 * /api/auth/forgotpassword:
 *   post:
 *     summary: Request password reset
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Reset email sent
 *       400:
 *         description: Bad request
 */
router.post('/forgotpassword', validate(forgotPasswordSchema), forgotPassword);
/**
 * @swagger
 * /api/auth/resetpassword/{token}:
 *   put:
 *     summary: Reset password
 *     tags: [Auth]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *             properties:
 *               password:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Bad request
 */
router.put('/resetpassword/:token', validate(resetPasswordSchema), resetPassword);

// --- Protected Routes ---
// Get user profile
/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved
 *       401:
 *         description: Unauthorized
 */
router.get('/profile', protect, async (req, res) => {
    try {
        const user = await require('../models/User').findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        res.json(user);
    } catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch profile", error: error.message });
    }
});

// Standard profile update (Text data like name, company name, etc.)
/**
 * @swagger
 * /api/auth/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Auth]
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
 *     responses:
 *       200:
 *         description: Profile updated
 *       401:
 *         description: Unauthorized
 */
router.put('/profile', protect, validate(updateProfileSchema), updateProfile);

/**
 * @swagger
 * /api/auth/profile:
 *   patch:
 *     summary: Partially update user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               companyDetails:
 *                 type: object
 *     responses:
 *       200:
 *         description: Profile updated
 *       401:
 *         description: Unauthorized
 */
router.patch('/profile', protect, validate(updateProfileSchema), updateProfile);

// New: Profile Picture / Logo Upload (File data)
// 'logo' is the key you must use in Postman (form-data)
/**
 * @swagger
 * /api/auth/upload-logo:
 *   post:
 *     summary: Upload user logo
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Logo uploaded
 *       401:
 *         description: Unauthorized
 */
router.post('/upload-logo', protect, upload.single('logo'), uploadLogo);
// Admin only: To get the list of all users
router.get('/users', protect, authorize('admin'), require('../controllers/authController').getUsers);

// Admin: Verify exhibitor documents
router.patch('/users/:userId/verify-docs', protect, verifyDocuments);

// Admin: Reject exhibitor documents
router.patch('/users/:userId/reject-docs', protect, rejectDocuments);

// Admin: Get registry logs
router.get('/registry-logs', protect, authorize('admin'), getRegistryLogs);

module.exports = router;