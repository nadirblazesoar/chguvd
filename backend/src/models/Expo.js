// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

const expoSchema = new mongoose.Schema({
    title: { 
        type: String, 
        required: true,
        trim: true 
    },
    description: { 
        type: String, 
        required: true 
    },
    date: { 
        type: Date, 
        required: true 
    },
    location: { 
        type: String, 
        required: true 
    },
    category: {
        type: String,
        enum: ['Tech', 'Medical', 'Education', 'Business', 'Other'],
        default: 'Tech'
    },
    theme: {
        type: String,
        enum: ['Innovation', 'Health & Wellness', 'Digital Transformation', 'Sustainability', 'Entrepreneurship', 'Industry 4.0', 'StartUp Hub', 'Enterprise Solutions', 'Research & Development', 'Other'],
        default: 'Innovation'
    },
    bannerUrl: { 
        type: String, 
        default: '' 
    }, // Optional: If you want to allow admin to upload an expo banner later
    admin: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    totalBooths: { type: Number, default: 50 },
    boothLayout: [{
        boothNumber: String,
        status: { type: String, enum: ['available', 'reserved', 'occupied'], default: 'available' },
        assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Expo', expoSchema);
