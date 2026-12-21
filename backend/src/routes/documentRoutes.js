// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { updateDocumentStatusSchema } = require('../schemas/documentSchema');
const upload = require('../middleware/uploadMiddleware');
const {
  uploadDocument,
  getUserDocuments,
  getDocument,
  downloadDocument,
  downloadDocumentByFilename,
  deleteDocument,
  getAdminDocuments,
  updateDocumentStatus
} = require('../controllers/documentController');

/**
 * @swagger
 * tags:
 *   - name: Documents
 *     description: Document upload and verification endpoints
 */

/**
 * @swagger
 * /api/documents/upload:
 *   post:
 *     summary: Upload a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               documentType:
 *                 type: string
 *     responses:
 *       201:
 *         description: Document uploaded successfully
 */
router.post('/upload', protect, upload.single('file'), uploadDocument);

/**
 * @swagger
 * /api/documents:
 *   get:
 *     summary: Get user's documents
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user's documents
 */
router.get('/', protect, getUserDocuments);

/**
 * @swagger
 * /api/documents/{id}:
 *   get:
 *     summary: Get a specific document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Document details
 */
/**
 * @swagger
 * /api/documents/file/{filename}:
 *   get:
 *     summary: Download a private document file by filename (authenticated)
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Document file
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Not found
 */
router.get('/file/:filename', protect, downloadDocumentByFilename);

router.get('/:id', protect, getDocument);

/**
 * @swagger
 * /api/documents/{id}/download:
 *   get:
 *     summary: Download a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Document file
 */
router.get('/:id/download', protect, downloadDocument);

/**
 * @swagger
 * /api/documents/{id}:
 *   delete:
 *     summary: Delete a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Document deleted
 */
router.delete('/:id', protect, deleteDocument);

/**
 * Admin: Get all documents for review
 */
router.get('/admin/all', protect, authorize('admin'), getAdminDocuments);

/**
 * Admin: Update document status
 */
router.put('/:id/status', protect, authorize('admin'), validate(updateDocumentStatusSchema), updateDocumentStatus);

module.exports = router;
