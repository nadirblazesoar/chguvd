// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { createInventorySchema, updateInventorySchema } = require('../schemas/inventorySchema');
const {
  addEquipment,
  getInventoryByBooth,
  getMyInventory,
  updateEquipment,
  deleteEquipment
} = require('../controllers/inventoryController');

/**
 * @swagger
 * tags:
 *   - name: Inventory
 *     description: Equipment and inventory management endpoints
 */

/**
 * @swagger
 * /api/inventory:
 *   post:
 *     summary: Add new equipment to inventory
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               boothId:
 *                 type: string
 *               equipmentName:
 *                 type: string
 *               category:
 *                 type: string
 *               quantity:
 *                 type: number
 *               powerConsumption:
 *                 type: number
 *     responses:
 *       201:
 *         description: Equipment added successfully
 */
router.post('/', protect, validate(createInventorySchema), addEquipment);

/**
 * @swagger
 * /api/inventory/my-inventory:
 *   get:
 *     summary: Get all inventory for logged-in exhibitor
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of equipment
 */
router.get('/my-inventory', protect, getMyInventory);

/**
 * @swagger
 * /api/inventory/booth/{boothId}:
 *   get:
 *     summary: Get inventory for a specific booth
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: boothId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booth inventory with stats
 */
router.get('/booth/:boothId', protect, getInventoryByBooth);

/**
 * @swagger
 * /api/inventory/{id}:
 *   put:
 *     summary: Update equipment
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               equipmentName:
 *                 type: string
 *               status:
 *                 type: string
 *     responses:
 *       200:
 *         description: Equipment updated successfully
 */
router.put('/:id', protect, validate(updateInventorySchema), updateEquipment);

/**
 * @swagger
 * /api/inventory/{id}:
 *   delete:
 *     summary: Delete equipment
 *     tags: [Inventory]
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
 *         description: Equipment deleted successfully
 */
router.delete('/:id', protect, deleteEquipment);

module.exports = router;
