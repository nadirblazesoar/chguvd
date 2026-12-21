# EventSphere Backend - Node.js/Express API Server

A robust and scalable Express.js backend for the EventSphere Management platform, handling expo management, booth allocation, ticketing, communication, and analytics.

## 📋 Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Server](#running-the-server)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Database Models](#database-models)
- [Authentication & Authorization](#authentication--authorization)
- [Error Handling](#error-handling)
- [Middleware](#middleware)
- [Contributing](#contributing)

---

## ✨ Features

### Core Functionality
- ✅ **User Management**: Multi-role authentication (Admin, Exhibitor, Attendee)
- ✅ **Expo Management**: Create, edit, delete, and manage expo events
- ✅ **Booth Management**: Allocate booths, track reservations, manage assignments
- ✅ **Ticketing System**: Attendee registration with multiple ticket types
- ✅ **Schedule Management**: Session creation, speaker assignment, time management
- ✅ **Communication Hub**: Direct messaging and inquiry system
- ✅ **Document Management**: Multi-type document upload and verification
- ✅ **Inventory Tracking**: Equipment management for booth setups
- ✅ **Search & Discovery**: Full-text search for exhibitors and sessions
- ✅ **Analytics & Reporting**: Real-time expo performance metrics

### Security Features
- 🔐 JWT-based authentication with token expiration
- 🔐 Role-based access control (RBAC)
- 🔐 Password encryption with bcryptjs
- 🔐 Secure password reset with token validation
- 🔐 Protected API endpoints with middleware
- 🔐 Helmet security headers

### Performance & Scalability
- ⚡ MongoDB Atlas for cloud database
- ⚡ Optimized database queries with indexes
- ⚡ Middleware for request validation
- ⚡ Error handling and logging
- ⚡ CORS configuration for frontend integration

---

## 📦 Prerequisites

Before running the backend, ensure you have:

- **Node.js**: v16.x or higher
- **npm**: v8.x or higher
- **MongoDB**: Atlas account or local MongoDB instance
- **Git**: For version control

### System Requirements
- RAM: Minimum 512MB (1GB recommended)
- Storage: 100MB free space
- Network: Internet connection for MongoDB Atlas

---

## 🚀 Installation

### Step 1: Clone the Repository

```bash
cd eventsphere-backend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your configuration
nano .env  # or use your preferred editor
```

**Required Variables:**
- `MONGO_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `NODE_ENV`: Environment (development/staging/production)
- `PORT`: Server port (default: 5000)

### Step 4: Verify Installation

```bash
# Check if dependencies are installed
npm list

# Verify Node and npm versions
node --version
npm --version
```

---

## ⚙️ Configuration

### Environment Setup

Create a `.env` file in the backend root directory:

```env
# Database
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/eventsphere?retryWrites=true&w=majority

# Authentication
JWT_SECRET=your_secure_secret_key_here
JWT_EXPIRE=1d

# Server
NODE_ENV=development
PORT=5000
HOST=localhost

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
```

### MongoDB Setup

1. **Create MongoDB Atlas Account**: [atlas.mongodb.com](https://atlas.mongodb.com)
2. **Create a Cluster**: Select free tier or higher
3. **Create Database**: Named `eventsphere`
4. **Get Connection String**: Copy from "Connect" button
5. **Update `.env`**: Paste connection string as `MONGO_URI`

### Optional Configurations

- **Email Service**: Configure SMTP for notifications
- **File Storage**: Set `UPLOAD_DIR` for document uploads
- **Logging**: Configure `LOG_LEVEL` and `LOG_FORMAT`

---

## 🏃 Running the Server

### Development Mode (with Auto-Reload)

```bash
npm run dev
```

The server will start at `http://localhost:5000` and auto-reload on file changes (using nodemon).

### Production Mode

```bash
npm start
```

### Verify Server is Running

- **Health Check**: Visit `http://localhost:5000/api/health`
- **API Docs**: Visit `http://localhost:5000/api-docs` (Swagger UI)
- **Console Output**: Should show:
  ```
  ✅ MongoDB Atlas Connected: cluster.mongodb.net
  🚀 Server is running on http://localhost:5000
  ```

---

## 📁 Project Structure

```
eventsphere-backend/
│
├── src/
│   ├── config/                          # Configuration files
│   │   ├── db.js                        # MongoDB connection
│   │   ├── clearDB.js                   # Database utilities
│   │   └── deleteStallsCollection.js    # Maintenance scripts
│   │
│   ├── controllers/                     # Business logic handlers
│   │   ├── authController.js            # Authentication logic
│   │   ├── boothController.js           # Booth management
│   │   ├── expoController.js            # Expo CRUD operations
│   │   ├── ticketController.js          # Ticket management
│   │   ├── sessionController.js         # Schedule management
│   │   ├── analyticsController.js       # Analytics & reporting
│   │   ├── messageController.js         # Direct messaging
│   │   ├── inquiryController.js         # Support inquiries
│   │   ├── documentController.js        # Document handling
│   │   ├── inventoryController.js       # Equipment tracking
│   │   └── searchController.js          # Search functionality
│   │
│   ├── middleware/                      # Express middleware
│   │   ├── authMiddleware.js            # JWT verification
│   │   ├── uploadMiddleware.js          # File upload handling
│   │   └── validate.js                  # Input validation
│   │
│   ├── models/                          # MongoDB schemas
│   │   ├── User.js                      # User schema
│   │   ├── Expo.js                      # Expo event schema
│   │   ├── Booth.js                     # Booth allocation schema
│   │   ├── Ticket.js                    # Ticket registration schema
│   │   ├── Session.js                   # Schedule schema
│   │   ├── Message.js                   # Messaging schema
│   │   ├── Inquiry.js                   # Inquiry schema
│   │   ├── Document.js                  # Document schema
│   │   ├── Inventory.js                 # Inventory schema
│   │   ├── Feedback.js                  # Feedback schema
│   │   └── Analytics.js                 # Analytics schema
│   │
│   ├── routes/                          # API route definitions
│   │   ├── authRoutes.js                # Authentication endpoints
│   │   ├── adminRoutes.js               # Admin-only endpoints
│   │   ├── expoRoutes.js                # Expo management
│   │   ├── boothRoutes.js               # Booth management
│   │   ├── ticketRoutes.js              # Ticket management
│   │   ├── sessionRoutes.js             # Session management
│   │   ├── messageRoutes.js             # Messaging endpoints
│   │   ├── inquiryRoutes.js             # Inquiry endpoints
│   │   ├── documentRoutes.js            # Document management
│   │   ├── inventoryRoutes.js           # Inventory management
│   │   ├── analyticsRoutes.js           # Analytics endpoints
│   │   ├── searchRoutes.js              # Search endpoints
│   │   └── feedbackRoutes.js            # Feedback endpoints
│   │
│   ├── schemas/                         # Validation schemas
│   │   └── authSchema.js                # Authentication validation
│   │
│   ├── uploads/                         # Uploaded files storage
│   │
│   └── server.js                        # Express app initialization
│
├── .env.example                         # Environment template
├── package.json                         # Dependencies
├── package-lock.json                    # Locked versions
└── README.md                            # This file
```

---

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Interactive Documentation
Visit `http://localhost:5000/api-docs` for Swagger UI with interactive endpoint testing.

### Core Endpoints

#### Authentication
```
POST   /auth/register              # User registration
POST   /auth/login                 # User login
POST   /auth/forgot-password       # Password reset request
POST   /auth/reset-password/:token # Reset password
POST   /auth/upload-logo           # Upload company logo
PUT    /auth/profile               # Update profile
```

#### Expo Management
```
POST   /expos                       # Create expo
GET    /expos                       # List expos
GET    /expos/:id                   # Get expo details
PUT    /expos/:id                   # Update expo
DELETE /expos/:id                   # Delete expo
GET    /expos/stats/:id             # Get expo statistics
```

#### Booth Management
```
POST   /booths/book                 # Book/create booth
GET    /booths/:expoId              # List booths for expo
GET    /booths/details/:id          # Get booth details
PUT    /booths/:id                  # Update booth
POST   /booths/:id/approve          # Admin approve booth
POST   /booths/:id/reject           # Admin reject booth
POST   /booths/:id/staff            # Add staff members
```

#### Ticketing
```
POST   /tickets                     # Create ticket
GET    /tickets/user                # Get user tickets
GET    /tickets/:expoId             # Get expo tickets
```

#### Sessions & Schedule
```
GET    /sessions/:expoId            # List sessions
POST   /sessions                    # Create session
PUT    /sessions/:id                # Update session
DELETE /sessions/:id                # Delete session
```

#### Communication
```
POST   /messages                    # Send message
GET    /messages                    # Get messages
POST   /inquiries                   # Create inquiry
GET    /inquiries                   # Get inquiries
```

#### Analytics
```
GET    /analytics/admin             # Admin dashboard stats
GET    /analytics/exhibitor-engagement/:expoId  # Exhibitor metrics
```

#### Additional Features
```
GET    /search                      # Search exhibitors
POST   /documents/upload            # Upload document
GET    /documents/:userId           # Get user documents
POST   /inventory                   # Add inventory
GET    /inventory/:boothId          # Get booth inventory
POST   /feedback                    # Submit feedback
```

---

## 🔐 Database Models

### User Schema
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: String (admin|exhibitor|attendee),
  companyDetails: {
    companyName: String,
    logoUrl: String,
    description: String
  },
  bookmarkedSessions: [Session._id],
  boothId: Booth._id,
  docStatus: String (pending|verified|approved|rejected),
  timestamps: true
}
```

### Expo Schema
```javascript
{
  title: String,
  description: String,
  date: Date,
  location: String,
  category: String (Tech|Medical|Education|Business|Other),
  admin: User._id,
  totalBooths: Number,
  boothLayout: Array,
  timestamps: true
}
```

### Booth Schema
```javascript
{
  expoId: Expo._id,
  exhibitor: User._id,
  companyName: String,
  boothNumber: Number (1-50),
  status: String (pending|approved|rejected|available),
  staffMembers: Array,
  timestamps: true
}
```

### Ticket Schema
```javascript
{
  expo: Expo._id,
  attendee: User._id,
  ticketType: String (General|VIP|Student),
  timestamps: true
}
```

---

## 🔐 Authentication & Authorization

### JWT Implementation

1. **Login**: User provides email/password
2. **Token Generation**: Server creates JWT token (valid for 1 day)
3. **Token Storage**: Client stores token in localStorage
4. **Protected Routes**: Include `Authorization: Bearer <token>` header
5. **Token Validation**: Middleware verifies and decodes JWT

### Token Format
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Role-Based Access

```javascript
// Admin only
router.post('/expos', protect, authorize('admin'), createExpo);

// Exhibitor only
router.post('/booths/book', protect, authorize('exhibitor'), bookBooth);

// Authenticated users
router.get('/expos', protect, getExpos);
```

### Available Roles
- **admin**: Full system access, event management, approvals
- **exhibitor**: Booth management, document upload, messaging
- **attendee**: Event browsing, registration, communication

---

## 🚨 Error Handling

### Error Response Format
```json
{
  "success": false,
  "message": "Error description",
  "error": "Additional error details (development only)"
}
```

### Common HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success | Successful data retrieval |
| 201 | Created | New resource created |
| 400 | Bad Request | Invalid input data |
| 401 | Unauthorized | Missing/invalid token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 500 | Server Error | Unexpected error |

### Error Handling Best Practices

- All endpoints wrapped in try-catch
- Descriptive error messages
- Proper HTTP status codes
- Detailed console logging in development
- Sensitive error details not exposed to client

---

## 🔧 Middleware

### Authentication Middleware
```javascript
// Verifies JWT token and attaches user to request
const { protect, authorize } = require('./middleware/authMiddleware');
```

### File Upload Middleware
```javascript
// Handles document uploads with validation
const upload = require('./middleware/uploadMiddleware');
```

### Validation Middleware
```javascript
// Validates input data using Zod
const { validate } = require('./middleware/validate');
```

### Security Middleware
```javascript
// Helmet for security headers
const helmet = require('helmet');
app.use(helmet());
```

---

## 📝 Logging

### Console Logging Patterns
```
✅ Success indicators
❌ Error indicators
🔐 Security-related logs
📋 Data operations
🚀 Server startup messages
```

### Example Logs
```
✅ MongoDB Atlas Connected: cluster.mongodb.net
🔐 Auth Middleware - Headers: Present
✅ Token extracted: Success
✅ User found: John Doe
🧹 Internal Cascade: Booths and Tickets cleared
```

---

## 🧪 Testing (Future Implementation)

To add tests, install testing dependencies:

```bash
npm install --save-dev jest supertest
```

Create test files in `tests/` directory:
```
tests/
├── unit/
│   ├── authController.test.js
│   └── boothController.test.js
├── integration/
│   ├── auth.test.js
│   └── expo.test.js
└── e2e/
    └── user-flow.test.js
```

---

## 🐛 Troubleshooting

### MongoDB Connection Issues
```bash
# Error: Cannot connect to MongoDB
# Solution: Check MONGO_URI in .env and verify Atlas IP whitelist
```

### JWT Token Errors
```bash
# Error: "Not authorized, token failed"
# Solution: Ensure token is valid and not expired. Re-login if needed.
```

### Port Already in Use
```bash
# Error: EADDRINUSE: address already in use :::5000
# Solution: Change PORT in .env or kill process using port 5000
```

### File Upload Issues
```bash
# Error: File upload failed
# Solution: Check UPLOAD_DIR exists and permissions are correct
mkdir -p ./uploads
chmod 755 ./uploads
```

---

## 📦 Dependencies Overview

| Package | Purpose | Version |
|---------|---------|---------|
| express | Web framework | ^5.2.1 |
| mongoose | MongoDB ODM | ^9.1.0 |
| jsonwebtoken | JWT authentication | ^9.0.3 |
| bcryptjs | Password hashing | ^3.0.3 |
| multer | File uploads | ^2.0.2 |
| cors | Cross-origin requests | ^2.8.5 |
| helmet | Security headers | ^8.1.0 |
| zod | Input validation | ^4.2.1 |
| swagger-jsdoc | API documentation | ^6.2.8 |
| dotenv | Environment variables | ^17.2.3 |

---

## 📞 Support & Contribution

### Reporting Issues
1. Check existing issues first
2. Provide detailed error messages
3. Include environment and version info
4. Attach relevant code snippets

### Contributing
1. Fork the repository
2. Create feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -m 'Add your feature'`
4. Push to branch: `git push origin feature/your-feature`
5. Submit pull request

---

## 📄 License

This project is part of EventSphere Management System.

---

## 👨‍💻 Development Team

- **Project Name**: EventSphere Management V3.0
- **Last Updated**: January 11, 2026
- **Status**: ✅ Production Ready

---

**For detailed API documentation, visit**: `http://localhost:5000/api-docs`

---

## Author

Built by **Muhammad Shees** — © 2026 — All Rights Reserved — see LICENSE.


