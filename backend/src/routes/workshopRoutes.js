const express = require('express');
const router = express.Router();
const {
    createWorkshop,
    getPublicWorkshops,
    getWorkshopsByExpo,
    getWorkshops,
    getWorkshopById,
    updateWorkshop,
    deleteWorkshop,
    registerWorkshop,
    unregisterWorkshop,
    getUserWorkshops
} = require('../controllers/workshopController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
    createWorkshopSchema,
    updateWorkshopSchema,
    registerWorkshopSchema
} = require('../schemas/workshopSchema');

/**
 * Public Routes
 */
router.get('/public', getPublicWorkshops);
router.get('/expo/:expoId', getWorkshopsByExpo);

/**
 * Protected Routes - Authenticated Users
 */
router.use(protect);
router.get('/user/registered', getUserWorkshops);
router.post('/:id/register', validate(registerWorkshopSchema), registerWorkshop);
router.post('/:id/unregister', unregisterWorkshop);

/**
 * Protected Routes - Admin Only
 */
router.use(authorize('admin'));
router.post('/', validate(createWorkshopSchema), createWorkshop);
router.get('/', getWorkshops);
router.get('/:id', getWorkshopById);
router.put('/:id', validate(updateWorkshopSchema), updateWorkshop);
router.delete('/:id', deleteWorkshop);

module.exports = router;
