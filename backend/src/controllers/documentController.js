// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const Document = require('../models/Document');
const User = require('../models/User');
const RegistryLog = require('../models/RegistryLog');
const path = require('path');
const fs = require('fs');

/**
 * Upload a document for verification
 */
exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { documentType } = req.body;
    if (!documentType) {
      return res.status(400).json({ message: 'Document type is required' });
    }

    // Check if user already has an approved/verified document of this type
    const existingDocument = await Document.findOne({
      userId: req.user.id,
      documentType: documentType,
      status: { $in: ['verified', 'approved'] } // Only check approved docs
    });

    if (existingDocument) {
      // Delete the uploaded file since we won't use it
      const filePath = require('path').join(__dirname, '../../', req.file.path);
      if (require('fs').existsSync(filePath)) {
        require('fs').unlinkSync(filePath);
      }
      
      return res.status(400).json({ 
        message: `You have already submitted an approved ${documentType.replace('_', ' ')} document. You can only submit one of each type.`,
        existingDocId: existingDocument._id
      });
    }

    // Check if user has a pending document of this type
    const pendingDocument = await Document.findOne({
      userId: req.user.id,
      documentType: documentType,
      status: 'pending'
    });

    if (pendingDocument) {
      // Delete the uploaded file
      const filePath = require('path').join(__dirname, '../../', req.file.path);
      if (require('fs').existsSync(filePath)) {
        require('fs').unlinkSync(filePath);
      }
      
      return res.status(400).json({ 
        message: `You already have a ${documentType.replace('_', ' ')} document pending review. Please wait for admin approval before submitting another.`,
        pendingDocId: pendingDocument._id
      });
    }

    // Create new document with pending status (requires admin review)
    const document = await Document.create({
      userId: req.user.id,
      documentType: documentType,
      fileName: req.file.filename,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      status: 'pending', // Always pending - admin must review and approve
      uploadedAt: new Date()
    });

    res.status(201).json({
      success: true,
      message: `${documentType.replace('_', ' ')} submitted successfully! Our admin team will review it shortly.`,
      document
    });
  } catch (err) {
    res.status(500).json({ message: 'Upload failed', error: err.message });
  }
};

/**
 * Get user's documents
 */
exports.getUserDocuments = async (req, res) => {
  try {
    const documents = await Document.find({ userId: req.user.id }).sort({ uploadedAt: -1 });
    res.json(documents);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch documents' });
  }
};

/**
 * Get a specific document
 */
exports.getDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check authorization
    if (document.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(document);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch document' });
  }
};

/**
 * Download a document
 */
exports.downloadDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check authorization
    const requesterId = (req.user?.id || req.user?._id)?.toString();
    const docUserId = (document.userId?._id || document.userId)?.toString();
    const isAdmin = req.user?.role === 'admin';

    if (!isAdmin && docUserId !== requesterId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    let filePath = path.join(__dirname, '../../', document.filePath);
    
    if (!fs.existsSync(filePath)) {
      const altPath = path.join(__dirname, '../../uploads-private/documents', document.fileName);
      if (fs.existsSync(altPath)) {
        filePath = altPath;
      } else {
        return res.status(404).json({ message: 'File not found on server' });
      }
    }

    res.download(filePath, document.fileName);
  } catch (err) {
    res.status(500).json({ message: 'Download failed' });
  }
};

/**
 * Download a document by filename (authenticated)
 * Serves private documents to admin or owning exhibitor
 */
exports.downloadDocumentByFilename = async (req, res) => {
  try {
    const { filename } = req.params;
    const document = await Document.findOne({ fileName: filename });
    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    const requesterId = (req.user?.id || req.user?._id)?.toString();
    const docUserId = (document.userId?._id || document.userId)?.toString();
    const isAdmin = req.user?.role === 'admin';

    if (!isAdmin && docUserId !== requesterId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    let filePath = path.join(__dirname, '../../', document.filePath);
    if (!fs.existsSync(filePath)) {
      const altPath = path.join(__dirname, '../../uploads-private/documents', filename);
      if (fs.existsSync(altPath)) {
        filePath = altPath;
      } else {
        return res.status(404).json({ success: false, message: 'File not found on server' });
      }
    }

    res.download(filePath, document.fileName);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Download failed' });
  }
};

/**
 * Delete a document
 */
exports.deleteDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check authorization
    if (document.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Delete file from disk
    const filePath = path.join(__dirname, '../../', document.filePath);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await Document.findByIdAndDelete(req.params.id);
    res.json({ message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Delete failed' });
  }
};

/**
 * Admin: Get all documents for review
 */
exports.getAdminDocuments = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = status ? { status } : {};

    const skip = (page - 1) * limit;
    const documents = await Document.find(filter)
      .populate('userId', 'name email companyDetails')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ uploadedAt: -1 });

    const total = await Document.countDocuments(filter);

    res.json({
      documents,
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch documents' });
  }
};

/**
 * Admin: Update document verification status
 */
exports.updateDocumentStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    
    if (!['pending', 'under-review', 'verified', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const document = await Document.findByIdAndUpdate(
      req.params.id,
      {
        status,
        rejectionReason: status === 'rejected' ? rejectionReason : null,
        reviewedAt: new Date(),
        reviewedBy: req.user.id
      },
      { new: true }
    ).populate('userId', 'name email');

    // If business license is approved, automatically verify the user
    if (document && status === 'approved' && document.documentType === 'business_license') {
      await User.findByIdAndUpdate(document.userId._id, { docStatus: 'verified' });
      
      // Update registry logs for this user to show verified
      await RegistryLog.updateMany(
        { userId: document.userId._id },
        { verification: 'verified' }
      );
    }

    // If all documents are verified, update user docStatus (legacy logic)
    if (document && status === 'verified') {
      const pendingDocs = await Document.findOne({ 
        userId: document.userId._id,
        status: { $in: ['pending', 'rejected'] }
      });

      if (!pendingDocs) {
        await User.findByIdAndUpdate(document.userId._id, { docStatus: 'verified' });
      }
    }

    res.json({
      success: true,
      message: `Document marked as ${status}${status === 'approved' && document.documentType === 'business_license' ? ' ✅ Exhibitor verified!' : ''}`,
      document
    });
  } catch (err) {
    res.status(500).json({ message: 'Update failed' });
  }
};
