const { verifyCaptcha, isCaptchaEnabled, CAPTCHA_RESULT } = require('../utils/captcha');
const { sendError } = require('../utils/httpResponses');

const CAPTCHA_MESSAGE = 'No pudimos verificar que sos una persona. Completá la verificación e intentá de nuevo.';

/**
 * Exige un captcha válido en `req.body.captchaToken` (formularios públicos sin sesión).
 * Va después de `validateBody`. Si Cloudflare está caído deja pasar: el límite por IP
 * sigue frenando el abuso y el formulario (p. ej. arrepentimiento, exigido por ley) no se cae.
 */
const requireCaptcha = async (req, res, next) => {
  if (!isCaptchaEnabled()) return next();

  const token = req.body.captchaToken;
  if (!token) return sendError(res, 400, 'CAPTCHA_REQUIRED', CAPTCHA_MESSAGE);

  const result = await verifyCaptcha(token, req.ip);
  if (result === CAPTCHA_RESULT.FAILED) return sendError(res, 400, 'CAPTCHA_FAILED', CAPTCHA_MESSAGE);
  return next();
};

module.exports = { requireCaptcha };
