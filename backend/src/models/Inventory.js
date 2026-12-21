// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  boothId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booth',
    required: true
  },
  exhibitorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  equipmentName: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['Electronics', 'Furniture', 'Networking', 'Electrical', 'Displays', 'Other'],
    required: true
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1
  },
  powerConsumption: {
    type: Number, // in watts
    default: 0
  },
  status: {
    type: String,
    enum: ['Pending', 'In Use', 'Delivered', 'Returned', 'Damaged'],
    default: 'Pending'
  },
  serialNumber: {
    type: String,
    default: null
  },
  description: {
    type: String,
    default: ''
  },
  addedAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true, collection: 'inventory' });

module.exports = mongoose.model('Inventory', inventorySchema);
