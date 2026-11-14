const { z } = require('zod');
const { unitVariantsSchema, MAX_ORDER_ITEMS, MAX_UNITS_PER_LINE, MAX_ID_LENGTH } = require('./checkoutSchema');

/**
 * Contrato de `PUT /api/cart`. Solo líneas (qué producto, cuántas unidades y qué opciones):
 * precio, nombre y stock no se guardan porque el checkout los toma de la base al comprar.
 * Los límites son los mismos del checkout para que un carrito guardado siempre sea comprable.
 */

const LINE_MESSAGE = 'Los datos del carrito no son válidos.';

// Siempre texto: el id llega como número o string según de dónde lo sacó el front.
const productIdSchema = z.union(
  [z.string().trim().min(1).max(MAX_ID_LENGTH), z.number().int().positive()],
  { error: LINE_MESSAGE }
).transform(String);

const cartLineSchema = z.strictObject({
  productId: productIdSchema,
  quantity: z.number({ error: LINE_MESSAGE }).int(LINE_MESSAGE).min(1, LINE_MESSAGE).max(MAX_UNITS_PER_LINE, LINE_MESSAGE),
  unitVariants: z.array(unitVariantsSchema, { error: LINE_MESSAGE }).max(MAX_UNITS_PER_LINE, LINE_MESSAGE).default([]),
}, { error: LINE_MESSAGE }).refine((line) => line.unitVariants.length <= line.quantity, LINE_MESSAGE);

const hasUniqueProducts = (items) => new Set(items.map((line) => line.productId)).size === items.length;

const saveCartSchema = z.strictObject({
  items: z.array(cartLineSchema, { error: LINE_MESSAGE })
    .max(MAX_ORDER_ITEMS, `El carrito admite hasta ${MAX_ORDER_ITEMS} productos distintos.`)
    .refine(hasUniqueProducts, 'Hay productos repetidos en el carrito.'),
}, { error: LINE_MESSAGE });

module.exports = { saveCartSchema };
