// SQL de la tabla google_calendar (autorización del usuario para su calendario)
const db = require('../config/config');

async function guardar({ usuarioId, correo, refreshToken }) {
    await db.query(
        `INSERT INTO google_calendar (usuario_id, correo_google, refresh_token) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE correo_google = VALUES(correo_google), refresh_token = VALUES(refresh_token)`,
        [usuarioId, correo, refreshToken]
    );
}

async function obtener(usuarioId) {
    const [filas] = await db.query('SELECT correo_google, refresh_token FROM google_calendar WHERE usuario_id = ?', [usuarioId]);
    return filas[0] || null;
}

async function eliminar(usuarioId) {
    await db.query('DELETE FROM google_calendar WHERE usuario_id = ?', [usuarioId]);
}

module.exports = { guardar, obtener, eliminar };
