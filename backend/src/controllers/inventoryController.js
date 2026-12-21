const Inventory = require('../models/Inventory');
const Booth = require('../models/Booth');

/**
 * Add new equipment to inventory
 */
exports.addEquipment = async (req, res) => {
  try {
    const { boothId, equipmentName, category, quantity, powerConsumption, status, serialNumber, description } = req.body;

    // Validate required fields
    if (!boothId || !equipmentName || !category) {
      return res.status(400).json({ message: 'Booth ID, Equipment Name, and Category are required' });
    }

    // Verify booth exists and belongs to the user
    const booth = await Booth.findById(boothId);
    if (!booth) {
      return res.status(404).json({ message: 'Booth not found' });
    }

    if (booth.exhibitor?.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to add equipment to this booth' });
    }

    const equipment = await Inventory.create({
      boothId,
      exhibitorId: req.user.id,
      equipmentName,
      category,
      quantity: quantity || 1,
      powerConsumption: powerConsumption || 0,
      status: status || 'Pending',
      serialNumber,
      description
    });

    res.status(201).json({
      success: true,
      message: 'Equipment added successfully',
      data: equipment
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add equipment', error: error.message });
  }
};

/**
 * Get inventory by booth ID
 */
exports.getInventoryByBooth = async (req, res) => {
  try {
    const { boothId } = req.params;

    // Verify booth exists
    const booth = await Booth.findById(boothId);
    if (!booth) {
      return res.status(404).json({ message: 'Booth not found' });
    }

    // Check authorization
    if (booth.exhibitor?.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this booth inventory' });
    }

    const inventory = await Inventory.find({ boothId }).sort({ addedAt: -1 });

    // Calculate stats
    const totalPowerConsumption = inventory.reduce((sum, item) => sum + (item.powerConsumption * item.quantity), 0);
    const inventoryHealth = inventory.length > 0 ? 
      ((inventory.filter(i => i.status === 'In Use').length / inventory.length) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: inventory,
      stats: {
        totalItems: inventory.length,
        powerConsumption: (totalPowerConsumption / 1000).toFixed(2) + ' kW',
        inventoryHealth: inventoryHealth + '%'
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch inventory', error: error.message });
  }
};

/**
 * Get all inventory for logged-in exhibitor
 */
exports.getMyInventory = async (req, res) => {
  try {
    const inventory = await Inventory.find({ exhibitorId: req.user.id }).populate('boothId', 'boothNumber companyName').sort({ addedAt: -1 });

    res.json({
      success: true,
      data: inventory
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch inventory', error: error.message });
  }
};

/**
 * Update equipment
 */
exports.updateEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { equipmentName, category, quantity, powerConsumption, status, description } = req.body;

    const equipment = await Inventory.findById(id);
    if (!equipment) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    // Check authorization
    if (equipment.exhibitorId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Update fields
    if (equipmentName) equipment.equipmentName = equipmentName;
    if (category) equipment.category = category;
    if (quantity) equipment.quantity = quantity;
    if (powerConsumption !== undefined) equipment.powerConsumption = powerConsumption;
    if (status) equipment.status = status;
    if (description) equipment.description = description;
    equipment.updatedAt = new Date();

    await equipment.save();

    res.json({
      success: true,
      message: 'Equipment updated successfully',
      data: equipment
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update equipment', error: error.message });
  }
};

/**
 * Delete equipment
 */
exports.deleteEquipment = async (req, res) => {
  try {
    const { id } = req.params;

    const equipment = await Inventory.findById(id);
    if (!equipment) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    // Check authorization
    if (equipment.exhibitorId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Inventory.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Equipment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete equipment', error: error.message });
  }
};
