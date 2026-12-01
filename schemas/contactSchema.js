const { z } = require('zod');
const { isValidEmail, MAX_EMAIL_LENGTH } = require('../utils/emailValidation');
const { MAX_CAPTCHA_TOKEN_LENGTH } = require('../utils/captcha');

/**
 * Validación de borde de `POST /api/contact`. Los topes coinciden con el CHECK
 * `contact_messages_lengths` de la base: si se cambian, cambiar ambos.
 */

const MAX_NAME = 120;
const MAX_SUBJECT = 200;
const MAX_MESSAGE = 5000;

const requiredText = (label, max) => z.string({ error: `${label} es requerido` }).trim()
  .min(1, `${label} es requerido`).max(max, `Máximo ${max} caracteres`);

const captchaTokenSchema = z.string().max(MAX_CAPTCHA_TOKEN_LENGTH).optional();

const createContactMessageSchema = z.strictObject({
  name: requiredText('El nombre', MAX_NAME),
  email: z.string({ error: 'Ingresá un email válido' }).trim().toLowerCase()
    .max(MAX_EMAIL_LENGTH, 'El email es demasiado largo')
    .refine(isValidEmail, 'Ingresá un email válido'),
  subject: requiredText('El asunto', MAX_SUBJECT),
  message: requiredText('El mensaje', MAX_MESSAGE),
  captchaToken: captchaTokenSchema,
});

module.exports = { createContactMessageSchema, captchaTokenSchema };
