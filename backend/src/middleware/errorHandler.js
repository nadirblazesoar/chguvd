// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
/**
 * Global Error Sanitizer Middleware (Audit #20)
 * Intercepts all 500 Internal Server Error responses to prevent leaking
 * internal error messages, stack traces, database schema/constraints, or Mongoose details.
 * Logs full details on the server while returning a generic message to the client.
 */
const logger = require('../utils/logger');

const errorSanitizer = (req, res, next) => {
    const originalJson = res.json;

    res.json = function (body) {
        if (res.statusCode >= 500) {
            // Log real error details server-side only
            logger.error(`❌ [Internal Error] ${req.method} ${req.originalUrl}:`, body);

            // Strip internal details and return generic message
            const sanitized = {
                success: false,
                message: "Internal server error"
            };

            return originalJson.call(this, sanitized);
        }

        return originalJson.call(this, body);
    };

    next();
};

/**
 * Global Express Error Handler (Audit #20)
 * Catches any unhandled errors passed via next(err).
 */
const errorHandler = (err, req, res, next) => {
    logger.error(`❌ [Unhandled Error] ${req.method} ${req.originalUrl}:`, err.stack || err.message || err);

    const statusCode = err.status || err.statusCode || 500;

    if (statusCode >= 500) {
        return res.status(statusCode).json({
            success: false,
            message: "Internal server error"
        });
    }

    return res.status(statusCode).json({
        success: false,
        message: err.message || "An error occurred"
    });
};

module.exports = {
    errorSanitizer,
    errorHandler
};
