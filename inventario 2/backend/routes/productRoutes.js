 const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { productValidation } = require('../middleware/validate');

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas para todos los usuarios autenticados
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Rutas solo para administradores
router.post('/', adminMiddleware, productValidation, productController.createProduct);
router.put('/:id', adminMiddleware, productValidation, productController.updateProduct);
router.delete('/:id', adminMiddleware, productController.deleteProduct);

module.exports = router;