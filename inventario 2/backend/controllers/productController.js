const Product = require('../models/Product');
const Movement = require('../models/Movement');

// Obtener todos los productos
exports.getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      category,
      minStock,
      maxStock,
      sortBy = 'name',
      order = 'asc'
    } = req.query;
    
    // Construir query
    let query = {};
    
    // Búsqueda por texto
    if (search) {
      query.$text = { $search: search };
    }
    
    // Filtro por categoría
    if (category) {
      query.category = category;
    }
    
    // Filtro por stock
    if (minStock || maxStock) {
      query.stock = {};
      if (minStock) query.stock.$gte = parseInt(minStock);
      if (maxStock) query.stock.$lte = parseInt(maxStock);
    }
    
    // Configurar ordenamiento
    const sortOrder = order === 'desc' ? -1 : 1;
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder;
    
    // Ejecutar query con paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [products, total] = await Promise.all([
      Product.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit)),
      Product.countDocuments(query)
    ]);
    
    // Calcular estadísticas
    const totalProducts = await Product.countDocuments();
    const lowStockProducts = await Product.countDocuments({ 
      $expr: { $lte: ['$stock', '$minStock'] } 
    });
    
    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      stats: {
        total: totalProducts,
        lowStock: lowStockProducts
      }
    });
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Obtener un producto por ID
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    
    // Obtener movimientos recientes del producto
    const movements = await Movement.find({ product: product._id })
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json({
      product,
      recentMovements: movements
    });
  } catch (error) {
    console.error('Error al obtener producto:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Crear un nuevo producto
exports.createProduct = async (req, res) => {
  try {
    // Verificar si el código ya existe
    const existingProduct = await Product.findOne({ code: req.body.code });
    if (existingProduct) {
      return res.status(400).json({ error: 'El código del producto ya existe' });
    }
    
    const product = new Product(req.body);
    await product.save();
    
    res.status(201).json({
      message: 'Producto creado exitosamente',
      product
    });
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Actualizar un producto
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    
    // Verificar si el código ya existe (si se está actualizando)
    if (req.body.code && req.body.code !== product.code) {
      const existingProduct = await Product.findOne({ code: req.body.code });
      if (existingProduct) {
        return res.status(400).json({ error: 'El código del producto ya existe' });
      }
    }
    
    // Actualizar producto
    Object.assign(product, req.body);
    await product.save();
    
    res.json({
      message: 'Producto actualizado exitosamente',
      product
    });
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Eliminar un producto
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    
    // Verificar si hay movimientos asociados
    const movementsCount = await Movement.countDocuments({ product: product._id });
    if (movementsCount > 0) {
      return res.status(400).json({ 
        error: 'No se puede eliminar el producto porque tiene movimientos asociados' 
      });
    }
    
    await product.deleteOne();
    
    res.json({
      message: 'Producto eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};