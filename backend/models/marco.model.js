// SQL de usuario_marcos (marcos que cada usuario ya compró)
const db = require('../config/config');

async function clavesDe(usuarioId) {
    const [filas] = await db.query('SELECT marco FROM usuario_marcos WHERE usuario_id = ?', [usuarioId]);
    return filas.map(f => f.marco);
}

async function tiene(usuarioId, marco, con = db) {
    const [filas] = await con.query('SELECT 1 FROM usuario_marcos WHERE usuario_id = ? AND marco = ?', [usuarioId, marco]);
    return filas.length > 0;
}

async function agregar(usuarioId, marco, costo, con = db) {
    await con.query('INSERT INTO usuario_marcos (usuario_id, marco, costo_xp) VALUES (?, ?, ?)', [usuarioId, marco, costo]);
}

module.exports = { clavesDe, tiene, agregar };
