// SQL de la tabla pagos (órdenes de PayPal)
const db = require('../config/config');

async function insertar({ usuarioId, ordenId, monto, moneda }) {
    await db.query(
        'INSERT INTO pagos (usuario_id, paypal_order_id, monto, moneda) VALUES (?, ?, ?, ?)',
        [usuarioId, ordenId, monto, moneda]
    );
}

async function buscarPorOrden(ordenId) {
    const [filas] = await db.query('SELECT * FROM pagos WHERE paypal_order_id = ?', [ordenId]);
    return filas[0] || null;
}

async function actualizarEstado(id, estado) {
    await db.query('UPDATE pagos SET estado = ? WHERE id = ?', [estado, id]);
}

async function hayPendiente(usuarioId) {
    const [filas] = await db.query(
        "SELECT 1 FROM pagos WHERE usuario_id = ? AND estado = 'pendiente' LIMIT 1",
        [usuarioId]
    );
    return filas.length > 0;
}

module.exports = { insertar, buscarPorOrden, actualizarEstado, hayPendiente };
