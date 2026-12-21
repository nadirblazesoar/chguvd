const fs = require('fs');
const multer = require('multer');
const path = require('path');

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // SENSITIVE documents go to private folder; DISPLAY images (logos) go to public uploads
        if (file.fieldname === 'file' || req.baseUrl?.includes('documents') || req.originalUrl?.includes('/documents')) {
            const privateDir = path.join(__dirname, '../../uploads-private/documents');
            if (!fs.existsSync(privateDir)) {
                fs.mkdirSync(privateDir, { recursive: true });
            }
            cb(null, 'uploads-private/documents/');
        } else {
            const publicDir = path.join(__dirname, '../../uploads');
            if (!fs.existsSync(publicDir)) {
                fs.mkdirSync(publicDir, { recursive: true });
            }
            cb(null, 'uploads/');
        }
    },
    filename: (req, file, cb) => {
        // Creates a unique name: timestamp-originalname.ext
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

// Filter for documents: PDFs, images, Word docs, etc.
const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    const allowedExtensions = /jpeg|jpg|png|pdf|doc|docx/;
    
    const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedMimeTypes.includes(file.mimetype);

    if (extname && mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('Only images (JPEG, PNG), PDFs, and Word documents are allowed!'));
    }
};

const upload = multer({ 
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit (reduced from 50MB, audit #11)
    fileFilter 
});

module.exports = upload;