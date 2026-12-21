// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
/**
 * CORS Configuration
 * Origin is configurable via process.env.CORS_ORIGIN (comma-separated list for dev + prod).
 * Falls back to 'http://localhost:5173' if CORS_ORIGIN is unset or empty.
 */
const defaultOrigins = ['http://localhost:5173'];

const getCorsOptions = () => {
    const rawOrigins = process.env.CORS_ORIGIN;
    const origins = rawOrigins
        ? rawOrigins.split(',').map(origin => origin.trim()).filter(Boolean)
        : defaultOrigins;

    return {
        origin: origins.length > 0 ? origins : defaultOrigins,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    };
};

module.exports = { getCorsOptions, defaultOrigins };
