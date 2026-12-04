// SQL de la tabla completados (una fila por misión cumplida en un día)
const db = require('../config/config');

async function insertar({ misionId, usuarioId, fecha, xp }, con = db) {
    await con.query(
        'INSERT INTO completados (mision_id, usuario_id, fecha, xp_ganada) VALUES (?, ?, ?, ?)',
        [misionId, usuarioId, fecha, xp]
    );
}

// Una misión difícil siempre da 30 XP, así se cuentan aunque la misión ya se haya eliminado
async function estadisticas(usuarioId, con = db) {
    const [filas] = await con.query(
        `SELECT COUNT(*) AS completadas, COUNT(DISTINCT fecha) AS dias,
                COALESCE(SUM(xp_ganada = 30), 0) AS dificiles
         FROM completados WHERE usuario_id = ?`,
        [usuarioId]
    );
    const [formados] = await con.query(
        'SELECT COUNT(*) AS total FROM misiones WHERE usuario_id = ? AND eliminada = 0 AND habito_formado_en IS NOT NULL',
        [usuarioId]
    );
    const f = filas[0];
    return {
        completadas: Number(f.completadas), dias: Number(f.dias), dificiles: Number(f.dificiles),
        habitos: Number(formados[0].total)
    };
}

async function diasEnRango(usuarioId, desde, hasta) {
    const [filas] = await db.query(
        `SELECT DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, COUNT(*) AS total FROM completados
         WHERE usuario_id = ? AND fecha BETWEEN ? AND ? GROUP BY fecha ORDER BY fecha`,
        [usuarioId, desde, hasta]
    );
    return filas.map(f => ({ fecha: f.fecha, total: Number(f.total) }));
}

async function misionesCreadasHasta(usuarioId, hasta) {
    const [filas] = await db.query(
        "SELECT DATE_FORMAT(creado_en, '%Y-%m-%d') AS fecha FROM misiones WHERE usuario_id = ? AND eliminada = 0 AND creado_en < DATE_ADD(?, INTERVAL 1 DAY)",
        [usuarioId, hasta]
    );
    return filas.map(f => f.fecha);
}

module.exports = { insertar, estadisticas, diasEnRango, misionesCreadasHasta };
