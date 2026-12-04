// SQL de horas_libres (las que el usuario declara por día) y de lo necesario para armar el plan del día
const db = require('../config/config');

async function obtener(usuarioId, fecha) {
    const [filas] = await db.query('SELECT horas FROM horas_libres WHERE usuario_id = ? AND fecha = ?', [usuarioId, fecha]);
    return filas[0] ? Number(filas[0].horas) : null;
}

async function guardar(usuarioId, fecha, horas) {
    await db.query(
        `INSERT INTO horas_libres (usuario_id, fecha, horas) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE horas = VALUES(horas)`,
        [usuarioId, fecha, horas]
    );
}

async function rango(usuarioId, desde, hasta) {
    const [filas] = await db.query(
        `SELECT DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, horas FROM horas_libres
         WHERE usuario_id = ? AND fecha BETWEEN ? AND ? ORDER BY fecha`,
        [usuarioId, desde, hasta]
    );
    return filas.map(f => ({ fecha: f.fecha, horas: Number(f.horas) }));
}

// Misiones cumplidas ese día agrupadas por XP ganada (la XP identifica la dificultad)
async function completadasDelDia(usuarioId, fecha) {
    const [filas] = await db.query(
        'SELECT xp_ganada, COUNT(*) AS cantidad FROM completados WHERE usuario_id = ? AND fecha = ? GROUP BY xp_ganada',
        [usuarioId, fecha]
    );
    return filas.map(f => ({ xp: Number(f.xp_ganada), cantidad: Number(f.cantidad) }));
}

async function pendientesDelDia(usuarioId, fecha) {
    const [filas] = await db.query(
        `SELECT m.id, m.titulo, m.dificultad FROM misiones m
         LEFT JOIN completados c ON c.mision_id = m.id AND c.fecha = ?
        WHERE m.usuario_id = ? AND m.eliminada = 0 AND c.id IS NULL ORDER BY m.id`,
        [fecha, usuarioId]
    );
    return filas;
}

module.exports = { obtener, guardar, rango, completadasDelDia, pendientesDelDia };
