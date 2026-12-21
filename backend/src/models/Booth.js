const mongoose = require('mongoose');

const boothSchema = new mongoose.Schema({
    expoId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Expo', 
        required: true 
    },
    exhibitor: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        default: null
    },
    companyName: { 
        type: String, 
        required: true 
    },
    companyLogo: { 
        type: String // Automatically synced from User Profile
    },
    description: { 
        type: String 
    },
    boothNumber: { 
        type: Number, 
        required: true,
        min: 1,
        max: 50
    },
    staffMembers: [{
        name: {
            type: String,
            required: true
        },
        email: {
            type: String,
            required: true
        },
        designation: {
            type: String,
            required: true
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    status: { 
        type: String, 
        enum: ['pending', 'approved', 'rejected', 'available', 'reserved', 'occupied'],
        default: 'pending'
    }
}, { timestamps: true, collection: 'booths' });

// Unique compound index on expoId and boothNumber with a partial filter to exclude null/missing boothNumbers
boothSchema.index(
    { expoId: 1, boothNumber: 1 },
    { 
        unique: true, 
        partialFilterExpression: { 
            boothNumber: { $type: 'number' } 
        } 
    }
);
// Application logic retains code validation as a fallback

module.exports = mongoose.model('Booth', boothSchema);
