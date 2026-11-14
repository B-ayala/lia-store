const Cart = require('../models/Cart');
const logger = require('../utils/logger');
const { sendError } = require('../utils/httpResponses');

/**
 * @desc    Carrito guardado de la cuenta logueada (vacío si nunca guardó).
 * @route   GET /api/cart
 */
const getCart = async (req, res) => {
  try {
    const items = await Cart.getItems(req.user.id);
    return res.status(200).json({ success: true, items });
  } catch (error) {
    logger.error('cart_read_failed', { userId: req.user.id, code: error.code, message: error.message });
    return sendError(res, 500, 'INTERNAL_ERROR', 'No pudimos recuperar tu carrito. Intentá de nuevo.');
  }
};

/**
 * @desc    Reemplaza el carrito guardado de la cuenta logueada (idempotente: gana el último guardado).
 * @route   PUT /api/cart
 */
const saveCart = async (req, res) => {
  try {
    await Cart.saveItems(req.user.id, req.body.items);
    return res.status(200).json({ success: true, items: req.body.items });
  } catch (error) {
    logger.error('cart_save_failed', { userId: req.user.id, code: error.code, message: error.message });
    return sendError(res, 500, 'INTERNAL_ERROR', 'No pudimos guardar tu carrito. Intentá de nuevo.');
  }
};

module.exports = { getCart, saveCart };
