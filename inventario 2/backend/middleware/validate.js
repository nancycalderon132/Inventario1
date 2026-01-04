const { body, validationResult } = require('express-validator');

const validate = (validations) => {
  return async (req, res, next) => {
    // Ejecutar validaciones
    await Promise.all(validations.map(validation => validation.run(req)));
    
    // Verificar errores
    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }
    
    // Retornar errores
    res.status(400).json({ errors: errors.array() });
  };
};

// Validaciones para usuarios
const registerValidation = validate([
  body('name').notEmpty().withMessage('El nombre es requerido'),
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('role').isIn(['admin', 'user']).withMessage('Rol inválido')
]);

const loginValidation = validate([
  body('email').isEmail().withMessage('Email inválido'),
  body('password').notEmpty().withMessage('La contraseña es requerida')
]);

// Validaciones para productos
const productValidation = validate([
  body('code').notEmpty().withMessage('El código es requerido'),
  body('name').notEmpty().withMessage('El nombre es requerido'),
  body('category').isIn(['papeleria', 'escritura', 'mochilas', 'organizacion', 'arte', 'otros'])
    .withMessage('Categoría inválida'),
  body('stock').isInt({ min: 0 }).withMessage('El stock debe ser un número positivo'),
  body('minStock').isInt({ min: 0 }).withMessage('El stock mínimo debe ser un número positivo'),
  body('price').isFloat({ min: 0 }).withMessage('El precio debe ser un número positivo')
]);

// Validaciones para movimientos
const movementValidation = validate([
  body('productId').notEmpty().withMessage('El ID del producto es requerido'),
  body('type').isIn(['entrada', 'salida', 'ajuste']).withMessage('Tipo de movimiento inválido'),
  body('quantity').isInt({ min: 1 }).withMessage('La cantidad debe ser un número positivo'),
  body('reason').notEmpty().withMessage('El motivo es requerido')
]);

module.exports = {
  registerValidation,
  loginValidation,
  productValidation,
  movementValidation
};