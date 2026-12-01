const express = require('express');
const router = express.Router();
const { createContactMessage, listContactMessages } = require('../controllers/contactController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const { createRateLimit } = require('../middleware/rateLimit');
const { noStore } = require('../middleware/httpCache');
const { validateBody } = require('../middleware/validateBody');
const { requireCaptcha } = require('../middleware/requireCaptcha');
const { createContactMessageSchema } = require('../schemas/contactSchema');

// Público y sin sesión: una persona escribe una o dos veces; un script no debe llenar la tabla.
const createIpLimit = createRateLimit({ name: 'contact-create-ip', windowMs: 10 * 60 * 1000, max: 5 });
const adminLimit = createRateLimit({ name: 'contact-admin', windowMs: 60 * 1000, max: 120 });

// Contienen datos personales: ninguna respuesta es cacheable.
router.use(noStore);

router.post('/', createIpLimit, validateBody(createContactMessageSchema), requireCaptcha, createContactMessage);
router.get('/', adminLimit, authMiddleware, adminMiddleware, listContactMessages);

module.exports = router;
