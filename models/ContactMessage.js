const { pool } = require('../config/database');

/** Mensajes del formulario de contacto (tabla public.contact_messages). */
class ContactMessage {
  static async create({ name, email, subject, message }) {
    const { rows } = await pool.query(
      `INSERT INTO public.contact_messages (name, email, subject, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id, created_at`,
      [name, email, subject, message]
    );
    return rows[0];
  }

  /** Página de mensajes, más nuevos primero; el total viaja en la misma consulta. */
  static async findPage({ limit, offset }) {
    const { rows } = await pool.query(
      `SELECT id, name, email, subject, message, created_at, COUNT(*) OVER()::int AS total_count
         FROM public.contact_messages
        ORDER BY created_at DESC NULLS LAST, id DESC
        LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return {
      rows: rows.map(({ total_count, ...message }) => message),
      total: rows.length > 0 ? rows[0].total_count : 0,
    };
  }
}

module.exports = ContactMessage;
