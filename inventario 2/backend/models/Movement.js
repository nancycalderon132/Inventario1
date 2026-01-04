const mongoose = require('mongoose');

const movementSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['entrada', 'salida', 'ajuste']
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  previousStock: {
    type: Number,
    required: true,
    min: 0
  },
  newStock: {
    type: Number,
    required: true,
    min: 0
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Índices para consultas frecuentes
movementSchema.index({ createdAt: -1 });
movementSchema.index({ product: 1, createdAt: -1 });
movementSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Movement', movementSchema);