// SQL de la tabla misiones (incluye la racha de cada hábito); completada_hoy sale de cruzar con completados en la fecha dada
const db = require('../config/config');

const SELECCION = `SELECT m.id, m.titulo, m.descripcion, m.dificultad, m.creado_en,
                          m.racha_habito, m.mejor_racha, m.ultima_fecha_cumplida, m.habito_formado_en,
                          (c.id IS NOT NULL) AS completada_hoy
                   FROM misiones m
                   LEFT JOIN completados c ON c.mision_id = m.id AND c.fecha = ?`;

async function listarDeUsuario(usuarioId, hoy) {
    const [filas] = await db.query(
        `${SELECCION} WHERE m.usuario_id = ? AND m.eliminada = 0 ORDER BY m.creado_en DESC, m.id DESC`,
        [hoy, usuarioId]
    );
    return filas;
}

async function buscar(id, usuarioId, hoy, con = db) {
    const [filas] = await con.query(
        `${SELECCION} WHERE m.id = ? AND m.usuario_id = ? AND m.eliminada = 0`,
        [hoy, id, usuarioId]
    );
    return filas[0] || null;
}

async function insertar(usuarioId, { titulo, descripcion, dificultad }) {
    const [r] = await db.query(
        'INSERT INTO misiones (usuario_id, titulo, descripcion, dificultad) VALUES (?, ?, ?, ?)',
        [usuarioId, titulo, descripcion, dificultad]
    );
    return r.insertId;
}

async function actualizar(id, usuarioId, { titulo, descripcion }) {
    await db.query(
        'UPDATE misiones SET titulo = ?, descripcion = ? WHERE id = ? AND usuario_id = ? AND eliminada = 0',
        [titulo, descripcion, id, usuarioId]
    );
}

// Guarda la racha del hábito; habito_formado_en se llena una sola vez, al llegar a la meta
async function actualizarHabito(id, { racha, mejorRacha, fecha, formadoAhora }, con) {
    await con.query(
        `UPDATE misiones SET racha_habito = ?, mejor_racha = ?, ultima_fecha_cumplida = ?,
                habito_formado_en = IF(?, NOW(), habito_formado_en)
        WHERE id = ? AND eliminada = 0`,
        [racha, mejorRacha, fecha, formadoAhora, id]
    );
}

async function eliminar(id, usuarioId) {
    const [r] = await db.query('DELETE FROM misiones WHERE id = ? AND usuario_id = ?', [id, usuarioId]);
    return r.affectedRows;
}

// Panel admin: todas las misiones con su dueño
async function listarTodasConUsuario() {
    const [filas] = await db.query(
        `SELECT m.id, m.titulo, m.dificultad, m.creado_en, u.id AS usuario_id,
                u.nombre AS usuario_nombre, u.correo AS usuario_correo
         FROM misiones m JOIN usuarios u ON u.id = m.usuario_id
         WHERE m.eliminada = 0
         ORDER BY m.creado_en DESC, m.id DESC`
    );
    return filas;
}

// Para avisar al dueño cuando el admin elimina su misión
async function buscarConDueno(id) {
    const [filas] = await db.query(
        `SELECT m.id, m.titulo, u.nombre AS usuario_nombre, u.correo AS usuario_correo
        FROM misiones m JOIN usuarios u ON u.id = m.usuario_id
        WHERE m.id = ? AND m.eliminada = 0`,
        [id]
    );
    return filas[0] || null;
}

async function eliminarPorId(id) {
    const [r] = await db.query('UPDATE misiones SET eliminada = 1 WHERE id = ? AND eliminada = 0', [id]);
    return r.affectedRows;
}

// Recordatorios: misiones sin completar hoy de cuentas activas con suscripción vigente
async function pendientesDeHoy(hoy) {
    const [filas] = await db.query(
        `SELECT u.id AS usuario_id, u.correo, u.nombre, m.titulo
         FROM misiones m JOIN usuarios u ON u.id = m.usuario_id
         WHERE u.activo = TRUE AND u.rol = 'usuario'
           AND m.eliminada = 0
           AND EXISTS (SELECT 1 FROM pagos p WHERE p.usuario_id = u.id AND p.estado = 'confirmado'
                       AND DATE_ADD(p.fecha, INTERVAL 1 MONTH) > NOW())
           AND NOT EXISTS (SELECT 1 FROM completados c WHERE c.mision_id = m.id AND c.fecha = ?)
         ORDER BY u.id, m.id`,
        [hoy]
    );
    return filas;
}

// Hábitos en progreso (aún sin los 21 días) cuyo último cumplimiento fue anteayer: se rompieron ayer
async function habitosPerdidos(anteayer) {
    const [filas] = await db.query(
        `SELECT m.usuario_id, m.titulo, m.racha_habito
         FROM misiones m JOIN usuarios u ON u.id = m.usuario_id
         WHERE u.activo = TRUE AND u.rol = 'usuario' AND m.habito_formado_en IS NULL
           AND m.eliminada = 0 AND m.racha_habito > 0 AND m.ultima_fecha_cumplida = ?`,
        [anteayer]
    );
    return filas;
}

module.exports = {
    buscarConDueno, habitosPerdidos,
    listarDeUsuario, buscar, insertar, actualizar, actualizarHabito, eliminar, listarTodasConUsuario, eliminarPorId, pendientesDeHoy
};
