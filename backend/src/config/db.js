// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        logger.info(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
    } catch (error) {
        logger.error(`❌ Connection Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;