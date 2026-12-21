// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const rateLimit = require('express-rate-limit');

/**
 * Strict rate limiter for sensitive authentication routes (e.g., login, register)
 * to slow down brute-force and credential stuffing attacks.
 * Sensible limit: 20 requests per 15-minute window per IP.
 */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // 20 requests per window per IP
    standardHeaders: true, // Return standard RateLimit-* headers
    legacyHeaders: false, // Disable X-RateLimit-* headers
    statusCode: 429,
    message: {
        success: false,
        message: 'Too many authentication attempts from this IP, please try again after 15 minutes'
    }
});

/**
 * General API rate limiter for general application routes
 * to prevent denial of service and automated scraping while allowing normal single-user operation.
 * Sensible limit: 1000 requests per 15-minute window per IP.
 */
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // 1000 requests per window per IP
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    message: {
        success: false,
        message: 'Too many requests from this IP, please try again after 15 minutes'
    }
});

module.exports = {
    authLimiter,
    apiLimiter
};
