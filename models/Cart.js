const { pool } = require('../config/database');

/** Carrito guardado por cuenta (tabla public.carts): una fila por usuario con sus líneas. */
class Cart {
  static async getItems(userId) {
    const { rows } = await pool.query('SELECT items FROM public.carts WHERE user_id = $1', [userId]);
    return rows[0] ? rows[0].items : [];
  }

  static async saveItems(userId, items) {
    await pool.query(
      `INSERT INTO public.carts (user_id, items, updated_at)
       VALUES ($1, $2::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET items = EXCLUDED.items, updated_at = now()`,
      [userId, JSON.stringify(items)]
    );
  }
}

module.exports = Cart;
