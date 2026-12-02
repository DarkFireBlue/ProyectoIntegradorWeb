// SQL de insignias y de las que ha ganado cada usuario
const db = require('../config/config');

async function listarTodas(con = db) {
    const [filas] = await con.query('SELECT id, codigo, nombre, descripcion FROM insignias ORDER BY id');
    return filas;
}

async function listarDeUsuario(usuarioId, con = db) {
    const [filas] = await con.query(
        'SELECT insignia_id, fecha_obtenida FROM usuario_insignias WHERE usuario_id = ?',
        [usuarioId]
    );
    return filas;
}

async function buscarPorCodigo(codigo, con = db) {
    const [filas] = await con.query('SELECT id, codigo, nombre, descripcion FROM insignias WHERE codigo = ?', [codigo]);
    return filas[0] || null;
}

// INSERT IGNORE: si ya la tenía no se duplica
async function otorgar(usuarioId, insigniaId, con = db) {
    await con.query('INSERT IGNORE INTO usuario_insignias (usuario_id, insignia_id) VALUES (?, ?)', [usuarioId, insigniaId]);
}

module.exports = { buscarPorCodigo, listarTodas, listarDeUsuario, otorgar };
