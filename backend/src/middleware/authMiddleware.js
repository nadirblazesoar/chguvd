// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            
            const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
            
            req.user = await User.findById(decoded.id).select('-password');
            
            return next();
        } catch (error) {
            logger.error('❌ Token verification failed:', error.message);
            return res.status(401).json({ message: "Not authorized, token failed" });
        }
    }

    if (!token) {
        logger.error('❌ No token provided');
        return res.status(401).json({ message: "Not authorized, no token" });
    }
};

// Middleware to check for specific roles (like Admin)
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: `Role ${req.user.role} is not allowed to access this route` });
        }
        return next();
    };
};

module.exports = { protect, authorize };