const ContactMessage = require('../models/ContactMessage');
const logger = require('../utils/logger');
const { notifyContactMessage } = require('../services/contactNotifications');
const { sendError } = require('../utils/httpResponses');
const { boundedInt } = require('../utils/boundedInt');

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

/**
 * @desc    Guarda un mensaje del formulario de contacto (público) y avisa a la tienda por mail.
 * @route   POST /api/contact
 */
const createContactMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    const saved = await ContactMessage.create({ name, email, subject, message });
    logger.info('contact_message_received', { id: saved.id });
    notifyContactMessage({ name, email, subject, message });
    return res.status(201).json({ success: true });
  } catch (error) {
    logger.error('contact_create_failed', { code: error.code, message: error.message });
    return sendError(res, 500, 'INTERNAL_ERROR', 'No pudimos enviar tu mensaje. Intentá de nuevo en unos segundos.');
  }
};

/**
 * @desc    Lista los mensajes de contacto (admin), más nuevos primero.
 * @route   GET /api/contact?limit=&offset=
 */
const listContactMessages = async (req, res) => {
  try {
    const limit = boundedInt(req.query.limit, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
    const offset = boundedInt(req.query.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    const { rows, total } = await ContactMessage.findPage({ limit, offset });
    return res.json({ success: true, data: rows, total, limit, offset, hasMore: offset + rows.length < total });
  } catch (error) {
    logger.error('contact_list_failed', { code: error.code, message: error.message });
    return sendError(res, 500, 'INTERNAL_ERROR', 'No pudimos cargar los mensajes. Reintentá en unos segundos.');
  }
};

module.exports = { createContactMessage, listContactMessages };
