/**
 * Dueño de la orden o admin. El dueño es la cuenta que compró (`ventas.user_id`), no el email:
 * un email puede volver a registrarse después de borrar la cuenta y no debe heredar sus compras.
 */
const isOrderOwner = (user, order) => Boolean(user.id) && Boolean(order.user_id) && user.id === order.user_id;

const isOrderOwnerOrAdmin = (user, order) => isOrderOwner(user, order) || user.role === 'admin';

module.exports = { isOrderOwnerOrAdmin };
