const express = require('express');
const router = express.Router();
const movementController = require('../controllers/movementController');
const { authMiddleware } = require('../middleware/auth');
const { movementValidation } = require('../middleware/validate');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas para movimientos
router.get('/', movementController.getAllMovements);
router.post('/', movementValidation, movementController.createMovement);
router.get('/stats', movementController.getMovementStats);

module.exports = router;