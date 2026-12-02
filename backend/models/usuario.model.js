// SQL de la tabla usuarios; cada consulta trae la vigencia de la suscripción (último pago confirmado + 1 mes)
const db = require('../config/config');

// La foto pesa mucho, solo se trae cuando se necesita
function seleccion(conFoto) {
    return `SELECT u.id, u.correo, u.nombre, u.password_hash, u.rol, u.xp_total, u.nivel,
                   u.racha_actual, u.racha_max, u.ultima_fecha_cumplida, ${conFoto ? 'u.foto_url,' : ''}
                   u.marco, u.suscripcion_estado, u.activo, u.creado_en,
                   p.ultimo_pago, p.fecha_fin, COALESCE(p.fecha_fin > NOW(), 0) AS vigente
            FROM usuarios u
            LEFT JOIN (SELECT usuario_id, MAX(fecha) AS ultimo_pago,
                              DATE_ADD(MAX(fecha), INTERVAL 1 MONTH) AS fecha_fin
                       FROM pagos WHERE estado = 'confirmado' GROUP BY usuario_id) p
                   ON p.usuario_id = u.id`;
}

async function buscarPorId(id, { con = db, foto = false } = {}) {
    const [filas] = await con.query(`${seleccion(foto)} WHERE u.id = ?`, [id]);
    return filas[0] || null;
}

async function buscarPorCorreo(correo) {
    const [filas] = await db.query(`${seleccion(true)} WHERE u.correo = ?`, [correo]);
    return filas[0] || null;
}

async function insertar({ nombre, correo, passwordHash }) {
    const [r] = await db.query(
        'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
        [nombre, correo, passwordHash]
    );
    return r.insertId;
}

async function actualizarPerfil(id, { nombre, foto, marco }) {
    await db.query('UPDATE usuarios SET nombre = ?, foto_url = ?, marco = ? WHERE id = ?', [nombre, foto, marco, id]);
}

// Bloquea la fila para que dos completados simultáneos no se pisen
async function bloquear(id, con) {
    const [filas] = await con.query('SELECT * FROM usuarios WHERE id = ? FOR UPDATE', [id]);
    return filas[0] || null;
}

async function actualizarProgreso(id, { xp, nivel, racha, rachaMax, ultimaFecha }, con) {
    await con.query(
        `UPDATE usuarios SET xp_total = ?, nivel = ?, racha_actual = ?, racha_max = ?, ultima_fecha_cumplida = ?
         WHERE id = ?`,
        [xp, nivel, racha, rachaMax, ultimaFecha, id]
    );
}

async function marcarRachaPerdida(id, racha, ultimaFecha) {
    const [r] = await db.query(
        `UPDATE usuarios AS u SET racha_actual = 0
         WHERE u.id = ? AND u.activo = TRUE AND u.rol = 'usuario'
           AND u.racha_actual = ? AND u.ultima_fecha_cumplida = ?
           AND ${CON_SUSCRIPCION}`,
        [id, racha, ultimaFecha]
    );
    return r.affectedRows > 0;
}

async function actualizarSuscripcion(id, estado) {
    await db.query('UPDATE usuarios SET suscripcion_estado = ? WHERE id = ?', [estado, id]);
}

async function actualizarPassword(id, passwordHash) {
    await db.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [passwordHash, id]);
}

// Compra de marcos: baja la XP y deja el nivel que le corresponde (puede ser menor)
async function actualizarXpNivel(id, xp, nivel, con) {
    await con.query('UPDATE usuarios SET xp_total = ?, nivel = ? WHERE id = ?', [xp, nivel, id]);
}

// Vigencia de la suscripción en SQL (misma regla que seleccion(): último pago confirmado + 1 mes)
const CON_SUSCRIPCION = `EXISTS (SELECT 1 FROM pagos p WHERE p.usuario_id = u.id AND p.estado = 'confirmado'
                                  AND DATE_ADD(p.fecha, INTERVAL 1 MONTH) > NOW())`;

// Aviso de racha perdida: su último día cumplido fue anteayer, o sea que ayer ya no cumplió
async function rachasPerdidas(anteayer) {
    const [filas] = await db.query(
        `SELECT u.id, u.correo, u.nombre, u.racha_actual FROM usuarios u
         WHERE u.activo = TRUE AND u.rol = 'usuario' AND u.racha_actual > 0
           AND u.ultima_fecha_cumplida = ? AND ${CON_SUSCRIPCION}`,
        [anteayer]
    );
    return filas;
}

// Usuarios activos con suscripción vigente de entre los ids dados (lista vacía = sin consulta)
async function vigentesEntre(ids) {
    if (!ids.length) return [];
    const [filas] = await db.query(
        `SELECT u.id, u.correo, u.nombre FROM usuarios u
         WHERE u.id IN (?) AND u.activo = TRUE AND u.rol = 'usuario' AND ${CON_SUSCRIPCION}`,
        [ids]
    );
    return filas;
}

async function listar() {
    const [filas] = await db.query(`${seleccion(false)} ORDER BY u.creado_en DESC, u.id DESC`);
    return filas;
}

async function cambiarActivo(id, activo) {
    await db.query('UPDATE usuarios SET activo = ? WHERE id = ?', [activo, id]);
}

// Ranking: solo cuentas activas con rol usuario, ordenadas por nivel, XP y antigüedad
const FILTRO_RANKING = "activo = TRUE AND rol = 'usuario'";

async function topRanking(limite) {
    const [filas] = await db.query(
        `SELECT id, nombre, nivel, xp_total FROM usuarios WHERE ${FILTRO_RANKING}
         ORDER BY nivel DESC, xp_total DESC, id ASC LIMIT ?`,
        [limite]
    );
    return filas;
}

async function contarRanking() {
    const [filas] = await db.query(`SELECT COUNT(*) AS total FROM usuarios WHERE ${FILTRO_RANKING}`);
    return Number(filas[0].total);
}

async function posicionDe({ id, nivel, xp_total }) {
    const [filas] = await db.query(
        `SELECT COUNT(*) + 1 AS posicion FROM usuarios
         WHERE ${FILTRO_RANKING}
           AND (nivel > ? OR (nivel = ? AND xp_total > ?) OR (nivel = ? AND xp_total = ? AND id < ?))`,
        [nivel, nivel, xp_total, nivel, xp_total, id]
    );
    return Number(filas[0].posicion);
}

module.exports = {
    buscarPorId, buscarPorCorreo, insertar, actualizarPerfil, bloquear, actualizarProgreso,
    marcarRachaPerdida, actualizarSuscripcion, actualizarPassword, actualizarXpNivel,
    rachasPerdidas, vigentesEntre, CON_SUSCRIPCION, listar, cambiarActivo, topRanking, contarRanking, posicionDe
};
