/**
 * `imagesByOption` de la variante Color: color -> fotos de ese color.
 * La pertenencia de cada URL a `images[]` NO se valida acá: un PUT parcial puede
 * mandar `variants` sin `images`, así que el schema no tiene con qué compararla.
 */
const COLOR_VARIANT_NAME = 'color';
const MAX_COLOR_KEYS = 100;
const MAX_KEY_LENGTH = 100;
const MAX_URLS_PER_COLOR = 10;
const MAX_URL_LENGTH = 2000;
const ALLOWED_PROTOCOL = 'https:';
const ALLOWED_HOST = 'res.cloudinary.com';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const isColorVariantName = (name) => typeof name === 'string' && name.trim().toLowerCase() === COLOR_VARIANT_NAME;

const isAllowedCloudinaryUrl = (value) => {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== ALLOWED_PROTOCOL || url.hostname !== ALLOWED_HOST) return false;
  if (url.username || url.password || url.port) return false;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  return !cloudName || url.pathname.startsWith(`/${cloudName}/`);
};

/** @returns {string|null} problema de la lista de URLs de un color, o null. */
const findUrlsProblem = (urls) => {
  if (!Array.isArray(urls)) return 'debe ser un array de URLs.';
  if (urls.length > MAX_URLS_PER_COLOR) return `admite como máximo ${MAX_URLS_PER_COLOR} fotos.`;
  for (const url of urls) {
    if (typeof url !== 'string') return 'cada foto debe ser un string.';
    const trimmed = url.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_URL_LENGTH) return 'URL vacía o demasiado larga.';
    if (!isAllowedCloudinaryUrl(trimmed)) return 'cada foto debe ser una URL https de Cloudinary.';
  }
  return null;
};

const findKeyProblem = (key, knownOptions) => {
  const trimmed = key.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_KEY_LENGTH) return 'clave vacía o demasiado larga.';
  if (FORBIDDEN_KEYS.has(trimmed)) return 'clave no permitida.';
  if (!knownOptions.has(trimmed)) return 'no existe en options.';
  return null;
};

/** @returns {string|null} problema de `imagesByOption` para esa variante, o null. */
const findImagesByOptionProblem = (variant, imagesByOption) => {
  if (!isColorVariantName(variant.name)) return 'Solo la variante Color admite imagesByOption.';
  if (!isPlainObject(imagesByOption)) return 'imagesByOption debe ser un objeto.';
  const entries = Object.entries(imagesByOption);
  if (entries.length > MAX_COLOR_KEYS) return `imagesByOption admite como máximo ${MAX_COLOR_KEYS} colores.`;
  const knownOptions = new Set((variant.options || []).map((option) => option.trim()));
  for (const [key, urls] of entries) {
    const problem = findKeyProblem(key, knownOptions) || findUrlsProblem(urls);
    if (problem) return `imagesByOption["${key}"]: ${problem}`;
  }
  return null;
};

/** Reconstruye el mapa sin prototipo mutable, deduplicado y sin colores vacíos; undefined si queda vacío. */
const normalizeImagesByOption = (imagesByOption) => {
  const merged = new Map();
  for (const [key, urls] of Object.entries(imagesByOption)) {
    const trimmedKey = key.trim();
    const current = merged.get(trimmedKey) || new Set();
    urls.forEach((url) => current.add(url.trim()));
    merged.set(trimmedKey, current);
  }
  const entries = [...merged].filter(([, urls]) => urls.size > 0).map(([key, urls]) => [key, [...urls]]);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

module.exports = { findImagesByOptionProblem, normalizeImagesByOption };
