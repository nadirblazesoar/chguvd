// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
//Terminal Command to Run: node src/config/clearDB.js
const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');
const logger = require('../utils/logger');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const clearDatabase = async () => {
    try {
        // Production guard: block wiping database in production unless explicitly overridden
        const isProduction = process.env.NODE_ENV && process.env.NODE_ENV.toLowerCase() === 'production';
        const hasExplicitOverride = process.env.ALLOW_CLEAR_PRODUCTION_DB === 'true';

        if (isProduction && !hasExplicitOverride) {
            throw new Error("clearDB must not run in production mode unless ALLOW_CLEAR_PRODUCTION_DB=true is explicitly set");
        }

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing in .env file");
        }

        await mongoose.connect(process.env.MONGO_URI);
        logger.info("Connected to MongoDB for clearing...");

        const collections = await mongoose.connection.db.collections();
        for (let collection of collections) {
            await collection.deleteMany({});
            logger.info(`Cleared: ${collection.collectionName}`);
        }

        logger.info("✅ ALL DATA DELETED SUCCESSFULLY!");
        process.exit();
    } catch (error) {
        logger.error("❌ Cleanup Error:", error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    clearDatabase();
}

module.exports = clearDatabase;