const Movement = require('../models/Movement');
const Product = require('../models/Product');

// Obtener todos los movimientos
exports.getAllMovements = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      productId,
      type,
      startDate,
      endDate,
      userId
    } = req.query;
    
    // Construir query
    let query = {};
    
    // Filtro por producto
    if (productId) {
      query.product = productId;
    }
    
    // Filtro por tipo
    if (type) {
      query.type = type;
    }
    
    // Filtro por usuario
    if (userId) {
      query.user = userId;
    }
    
    // Filtro por fecha
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    
    // Ejecutar query con paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [movements, total] = await Promise.all([
      Movement.find(query)
        .populate('product', 'code name')
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Movement.countDocuments(query)
    ]);
    
    // Calcular estadísticas
    const totalEntries = await Movement.countDocuments({ type: 'entrada' });
    const totalExits = await Movement.countDocuments({ type: 'salida' });
    const totalAdjustments = await Movement.countDocuments({ type: 'ajuste' });
    
    res.json({
      movements,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      stats: {
        totalEntries,
        totalExits,
        totalAdjustments,
        totalMovements: total
      }
    });
  } catch (error) {
    console.error('Error al obtener movimientos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Crear un nuevo movimiento
exports.createMovement = async (req, res) => {
  try {
    const { productId, type, quantity, reason } = req.body;
    const userId = req.user._id;
    const userName = req.user.name;
    
    // Buscar producto
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    
    // Validar cantidad para salidas
    if (type === 'salida' && quantity > product.stock) {
      return res.status(400).json({ 
        error: 'Cantidad insuficiente en inventario' 
      });
    }
    
    // Calcular nuevo stock
    let newStock;
    switch (type) {
      case 'entrada':
        newStock = product.stock + quantity;
        break;
      case 'salida':
        newStock = product.stock - quantity;
        break;
      case 'ajuste':
        newStock = quantity;
        break;
      default:
        return res.status(400).json({ error: 'Tipo de movimiento inválido' });
    }
    
    // Crear movimiento
    const movement = new Movement({
      product: productId,
      productName: product.name,
      type,
      quantity,
      previousStock: product.stock,
      newStock,
      reason,
      user: userId,
      userName
    });
    
    // Actualizar stock del producto
    product.stock = newStock;
    
    // Guardar ambos en una transacción
    await Promise.all([
      movement.save(),
      product.save()
    ]);
    
    res.status(201).json({
      message: 'Movimiento registrado exitosamente',
      movement,
      updatedProduct: product
    });
  } catch (error) {
    console.error('Error al crear movimiento:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Obtener estadísticas de movimientos
exports.getMovementStats = async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate = new Date();
    switch (period) {
      case 'day':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setMonth(startDate.getMonth() - 1);
    }
    
    // Obtener estadísticas por tipo
    const stats = await Movement.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' }
        }
      }
    ]);
    
    // Obtener productos más movidos
    const topProducts = await Movement.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$product',
          productName: { $first: '$productName' },
          totalMovements: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' }
        }
      },
      {
        $sort: { totalQuantity: -1 }
      },
      {
        $limit: 10
      }
    ]);
    
    res.json({
      period,
      startDate,
      stats,
      topProducts
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};