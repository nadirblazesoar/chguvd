// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet'); // NFR: Security headers
const path = require('path');     // Needed for file paths
const fs = require('fs');         // Needed for file system operations
const connectDB = require('./config/db'); 
const logger = require('./utils/logger'); 
const swaggerJSDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

// 1. Import All Routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const expoRoutes = require('./routes/expoRoutes');
const boothRoutes = require('./routes/boothRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const workshopRoutes = require('./routes/workshopRoutes');
const searchRoutes = require('./routes/searchRoutes');
const messageRoutes = require('./routes/messageRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const documentRoutes = require('./routes/documentRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const exhibitorRoutes = require('./routes/exhibitorRoutes');
const aboutRoutes = require('./routes/aboutRoutes');
const publicRoutes = require('./routes/publicRoutes');
const { apiLimiter } = require('./middleware/rateLimiter');
const { errorSanitizer, errorHandler } = require('./middleware/errorHandler');
const { getCorsOptions } = require('./config/corsConfig');

// 2. Load Environment Variables
dotenv.config();

// 3. Initialize Express App
const app = express();

// Swagger definition
const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'EventSphere API',
    version: '1.0.0',
    description: 'API documentation for EventSphere backend',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  tags: [
    {
      name: 'Auth',
      description: 'Authentication related endpoints',
    },
    {
      name: 'Expos',
      description: 'Expo management endpoints',
    },
    {
      name: 'Booths',
      description: 'Booth management endpoints',
    },
    {
      name: 'Tickets',
      description: 'Ticket management endpoints',
    },
    {
      name: 'Sessions',
      description: 'Session management endpoints',
    },
    {
      name: 'Search',
      description: 'Search endpoints',
    },
    {
      name: 'Messages',
      description: 'Message endpoints',
    },
    {
      name: 'Inquiries',
      description: 'Inquiry endpoints',
    },
    {
      name: 'Support',
      description: 'Feedback and support endpoints',
    },
    {
      name: 'Analytics',
      description: 'Analytics and reporting endpoints',
    },
    {
      name: 'Exhibitors',
      description: 'Exhibitor directory endpoints',
    },
  ],
};

const options = {
  swaggerDefinition,
  apis: ['./src/routes/*.js'], // paths to files containing OpenAPI definitions
};

const specs = swaggerJSDoc(options);

// 4. Middleware
app.use(helmet({
    crossOriginResourcePolicy: false,
}));

// CORS Configuration with Authorization Header Support
app.use(cors(getCorsOptions()));

app.use(express.json());

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// --- STATIC FOLDER FOR UPLOADS ---
// This makes http://localhost:5000/uploads/image.jpg accessible
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// AUTO-CREATE UPLOADS FOLDER (PUBLIC DISPLAY IMAGES)
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
    logger.info("📁 Created 'uploads' directory for images.");
}

// AUTO-CREATE PRIVATE UPLOADS FOLDER (SENSITIVE DOCUMENTS - NOT STATICALLY SERVED)
const privateUploadDir = path.join(__dirname, '../uploads-private/documents');
if (!fs.existsSync(privateUploadDir)) {
    fs.mkdirSync(privateUploadDir, { recursive: true });
    logger.info("📁 Created 'uploads-private/documents' directory.");
}

// NFR Performance Monitoring: Custom Request Logger
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.debug(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
    });
    next();
});

// 5. Connect to MongoDB
connectDB();

// Central Error Sanitizer: Prevent internal error details from leaking in 500 responses (Audit #20)
app.use(errorSanitizer);

// 6. Define API Endpoints
// General API rate limiter for /api routes (health check '/' and static '/uploads' excluded)
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes); 
app.use('/api/admin', adminRoutes);
app.use('/api/expos', expoRoutes); 
app.use('/api/booths', boothRoutes); 
app.use('/api/tickets', ticketRoutes); 
app.use('/api/sessions', sessionRoutes);
app.use('/api/workshops', workshopRoutes); 
app.use('/api/search', searchRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/exhibitors', exhibitorRoutes);
app.use('/api/about', aboutRoutes);
app.use('/api/public', publicRoutes);
app.use('/api', analyticsRoutes);


// 7. Base Health Check Route
app.get('/', (req, res) => {
    res.status(200).send("🚀 EventSphere Backend is fully operational!");
});

// NFR Reliability: Global Error Handler (Audit #20)
app.use(errorHandler);

// 8. Start the Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    logger.info(`🚀 Server running on http://localhost:${PORT}`);
    logger.info(`✅ System logic: Auth, Expos, Booths, Tickets, and Schedules active.`);
    logger.info(`📸 Image System: /uploads folder is now public.`);
});