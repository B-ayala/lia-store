const express = require('express');
const router = express.Router();
const { getCart, saveCart } = require('../controllers/cartController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { createRateLimit } = require('../middleware/rateLimit');
const { noStore } = require('../middleware/httpCache');
const { validateBody } = require('../middleware/validateBody');
const { saveCartSchema } = require('../schemas/cartSchema');

// El front guarda con debounce: 60 por minuto sobra para uso real y frena un script.
const cartLimit = createRateLimit({ name: 'cart-user', windowMs: 60 * 1000, max: 60 });

router.use(noStore, cartLimit, authMiddleware);

router.get('/', getCart);
router.put('/', validateBody(saveCartSchema), saveCart);

module.exports = router;
