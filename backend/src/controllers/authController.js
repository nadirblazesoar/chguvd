// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const User = require('../models/User');
const RegistryLog = require('../models/RegistryLog');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendPasswordResetEmail, sendWelcomeEmail } = require('../utils/emailService');
const logger = require('../utils/logger');

// Register a new user
exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, companyName } = req.body;
        // Only allow non-privileged roles via self-registration; default to 'attendee'.
        const ALLOWED_SELF_REG_ROLES = ['attendee', 'exhibitor'];
        const role = ALLOWED_SELF_REG_ROLES.includes(req.body.role) ? req.body.role : 'attendee';

        const userExists = await User.findOne({ email });
        if (userExists) return res.status(400).json({ message: "User exists" });

        // Validate companyName for exhibitors
        if (role === 'exhibitor' && !companyName?.trim()) {
            return res.status(400).json({ message: "Company Name is required for Exhibitors" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // If an admin is creating an exhibitor, track the relationship
        const createdBy = (role === 'exhibitor' && req.user?.id) ? req.user.id : null;

        // Build companyDetails for exhibitors
        const companyDetails = (role === 'exhibitor' && companyName) 
          ? { companyName }
          : undefined;

        const user = await User.create({ 
          name, 
          email, 
          password: hashedPassword, 
          role,
          createdBy,
          ...(companyDetails && { companyDetails })
        });

        // Log successful registration
        try {
            await RegistryLog.create({
                userId: user._id,
                userName: user.name,
                email: user.email,
                role: user.role,
                action: 'registration',
                verification: (user.docStatus === 'approved' || user.docStatus === 'verified') ? 'verified' : (user.docStatus || 'pending'),
                ipAddress: req.ip || req.connection?.remoteAddress,
                userAgent: req.get('user-agent')
            });
        } catch (logErr) {
            logger.error('Error logging registration:', logErr);
        }

        res.status(201).json({ message: "User registered", userId: user._id });
    } catch (error) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// Login user & get token
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

        // Log successful logins
        try {
            await RegistryLog.create({
                userId: user._id,
                userName: user.name,
                email: user.email,
                role: user.role,
                action: 'login',
                verification: (user.docStatus === 'approved' || user.docStatus === 'verified') ? 'verified' : (user.docStatus || 'pending'),
                ipAddress: req.ip || req.connection?.remoteAddress,
                userAgent: req.get('user-agent')
            });
        } catch (logError) {
            logger.error('Error logging login:', logError);
            // Don't fail the login if logging fails
        }

        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};

// Update User Profile
exports.updateProfile = async (req, res) => {
    try {
        const targetUserId = req.params?.userId || req.params?.id || req.user?.id;

        if (!req.user?.id) {
            return res.status(401).json({ message: "Not authorized" });
        }

        // Verify authorization: users can only update their own profile unless admin
        if (targetUserId.toString() !== req.user.id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Access denied: You can only update your own profile" });
        }

        // Explicitly strip privileged and internal fields
        // Note: Password cannot be changed here; password changes require the dedicated reset flow
        const PRIVILEGED_FIELDS = [
            'role',
            'password',
            'passwordHash',
            'hash',
            '_id',
            'id',
            'isAdmin',
            'createdBy',
            'docStatus',
            'boothId',
            'bookmarkedSessions',
            'registeredSessions',
            'registeredWorkshops',
            'resetPasswordToken',
            'resetPasswordExpire',
            'createdAt',
            'updatedAt',
            '__v'
        ];
        PRIVILEGED_FIELDS.forEach(field => {
            delete req.body[field];
        });

        // Strict allowlist of editable profile fields based on User model and frontend usage:
        // [name, companyDetails.companyName, companyDetails.description, companyDetails.logoUrl, contactInfo.phone, contactInfo.website]
        const allowedUpdates = {};

        if (req.body.name !== undefined) {
            if (typeof req.body.name !== 'string' || !req.body.name.trim()) {
                return res.status(400).json({ message: "Name cannot be empty" });
            }
            allowedUpdates.name = req.body.name.trim();
        }

        // Support companyDetails (both nested object and flat keys sent by frontend)
        const companyName = req.body.companyDetails?.companyName ?? req.body.companyName;
        if (typeof companyName === 'string') {
            allowedUpdates['companyDetails.companyName'] = companyName.trim();
        }

        const description = req.body.companyDetails?.description ?? req.body.description;
        if (typeof description === 'string') {
            allowedUpdates['companyDetails.description'] = description.trim();
        }

        const logoUrl = req.body.companyDetails?.logoUrl ?? req.body.logoUrl;
        if (typeof logoUrl === 'string') {
            allowedUpdates['companyDetails.logoUrl'] = logoUrl.trim();
        }

        // Support contactInfo (both nested object and flat keys sent by frontend)
        const phone = req.body.contactInfo?.phone ?? req.body.phone;
        if (typeof phone === 'string') {
            allowedUpdates['contactInfo.phone'] = phone.trim();
        }

        const website = req.body.contactInfo?.website ?? req.body.website;
        if (typeof website === 'string') {
            allowedUpdates['contactInfo.website'] = website.trim();
        }

        // If no allowed fields were provided to update, return the existing user without modification
        if (Object.keys(allowedUpdates).length === 0) {
            const existingUser = await User.findById(targetUserId).select('-password');
            if (!existingUser) return res.status(404).json({ message: "User not found" });
            return res.json({ success: true, data: existingUser });
        }

        const user = await User.findByIdAndUpdate(
            targetUserId,
            { $set: allowedUpdates },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) return res.status(404).json({ message: "User not found" });

        res.json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ message: "Update failed", error: error.message });
    }
};

// --- NEW: Upload Logo Function ---
exports.uploadLogo = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        // Path where the image is stored
        const logoPath = `/uploads/${req.file.filename}`;

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        // Update the database field
        user.companyDetails = user.companyDetails || {};
        user.companyDetails.logoUrl = logoPath;
        
        await user.save();

        res.status(200).json({
            success: true,
            message: "Logo uploaded successfully!",
            logoUrl: logoPath
        });
    } catch (error) {
        res.status(500).json({ message: "Upload failed", error: error.message });
    }
};

// Forgot Password
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ success: false, message: "Email is required" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(200).json({ 
                success: true, 
                message: "If an account exists for this email, a reset link has been sent" 
            });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(20).toString('hex');
        user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

        await user.save();

        // Send email with reset link
        try {
            const baseURL = process.env.FRONTEND_URL || 'http://localhost:5173';
            await sendPasswordResetEmail(email, resetToken, baseURL);
            
            res.status(200).json({ 
                success: true, 
                message: "If an account exists for this email, a reset link has been sent" 
            });
        } catch (emailError) {
            // Clear reset token if email fails
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save();
            
            logger.error('Email send error:', emailError);
            return res.status(500).json({ 
                success: false, 
                message: "Failed to send reset email. Please try again later." 
            });
        }
    } catch (error) {
        logger.error('Forgot password error:', error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// Reset Password
exports.resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || password.length < 6) {
            return res.status(400).json({ 
                success: false, 
                message: "Password must be at least 6 characters long" 
            });
        }

        // Hash the token to compare with stored token
        const resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
        
        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ 
                success: false, 
                message: "Invalid or expired reset token. Please request a new password reset." 
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;

        await user.save();
        
        res.status(200).json({ 
            success: true, 
            message: "Password has been reset successfully! You can now log in with your new password." 
        });
    } catch (error) {
        logger.error('Reset password error:', error);
        res.status(500).json({ success: false, message: "Server error while resetting password" });
    }
};

// Admin only: To get the list of all users
exports.getUsers = async (req, res) => {
    try {
        const role = req.query.role;
        
        // Return users filtered by role (if provided)
        const filter = role ? { role } : {};
        
        const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch users" });
    }
};

// Admin only: Get latest user registrations (8 most recent)
exports.getLatestRegistrations = async (req, res) => {
    try {
        // Fetch latest exhibitor registrations (all exhibitors for this admin to manage)
        const users = await User.find({ role: 'exhibitor' })
            .sort({ createdAt: -1 })
            .limit(10)
            .select('-password');
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Verify exhibitor documents
exports.verifyDocuments = async (req, res) => {
    try {
        const { userId } = req.params;
        const adminId = req.user.id;
        
        // SECURITY: Verify this admin owns the exhibitor before updating
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        
        if (user.createdBy?.toString() !== adminId) {
            return res.status(403).json({ message: "Access denied: This exhibitor does not belong to you" });
        }
        
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { docStatus: 'approved' },
            { new: true }
        ).select('-password');
        
        res.json({ success: true, message: "Documents verified successfully", data: updatedUser });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Reject exhibitor documents
exports.rejectDocuments = async (req, res) => {
    try {
        const { userId } = req.params;
        const adminId = req.user.id;
        
        // SECURITY: Verify this admin owns the exhibitor before updating
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        
        if (user.createdBy?.toString() !== adminId) {
            return res.status(403).json({ message: "Access denied: This exhibitor does not belong to you" });
        }
        
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { docStatus: 'rejected' },
            { new: true }
        ).select('-password');
        
        res.json({ success: true, message: "Documents rejected", data: updatedUser });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get registry logs (Admin only)
exports.getRegistryLogs = async (req, res) => {
    try {
        const adminId = req.user.id;
        const limit = parseInt(req.query.limit) || 10;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;

        const queryRole = req.query.role;
        const filter = queryRole ? { role: queryRole } : {};

        const logs = await RegistryLog.find(filter)
            .sort({ timestamp: -1 })
            .skip(skip)
            .limit(limit)
            .populate('userId', 'name email companyDetails');

        const total = await RegistryLog.countDocuments(filter);

        res.status(200).json({
            success: true,
            count: logs.length,
            total,
            page,
            pages: Math.ceil(total / limit),
            data: logs
        });
    } catch (error) {
        logger.error('Error fetching registry logs:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};