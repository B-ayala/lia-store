const logger = require('./logger');

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const VERIFY_TIMEOUT_MS = 5000;
const MAX_CAPTCHA_TOKEN_LENGTH = 4096;

const RESULT = Object.freeze({ PASSED: 'passed', FAILED: 'failed', UNAVAILABLE: 'unavailable' });

/** Sin `TURNSTILE_SECRET_KEY` el captcha queda apagado (los límites por IP siguen activos). */
const isCaptchaEnabled = () => Boolean(process.env.TURNSTILE_SECRET_KEY);

/**
 * Valida un token de Cloudflare Turnstile. Si Cloudflare no responde devuelve `unavailable`:
 * quien llama decide si deja pasar (una caída de Cloudflare no debe tumbar un formulario).
 * @returns {Promise<'passed'|'failed'|'unavailable'>}
 */
const verifyCaptcha = async (token, remoteIp) => {
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token });
    if (remoteIp) body.set('remoteip', remoteIp);
    const response = await fetch(VERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS) });
    if (!response.ok) return RESULT.UNAVAILABLE;
    const data = await response.json();
    return data && data.success === true ? RESULT.PASSED : RESULT.FAILED;
  } catch (error) {
    logger.warn('captcha_verify_unavailable', { message: error.message });
    return RESULT.UNAVAILABLE;
  }
};

module.exports = { verifyCaptcha, isCaptchaEnabled, CAPTCHA_RESULT: RESULT, MAX_CAPTCHA_TOKEN_LENGTH };
