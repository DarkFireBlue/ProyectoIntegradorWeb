// Convierte filas de usuarios al formato del front y decide si la suscripción está vigente
const { rachaVigente, NIVEL_MAXIMO } = require('./gamificacion.service');
const { aIso } = require('./fecha');

function suscripcionVigente(fila) {
    return Boolean(fila.vigente) && fila.suscripcion_estado !== 'inactiva';
}

function formatear(f) {
    return {
        id: f.id,
        nombre: f.nombre,
        correo: f.correo,
        rol: f.rol,
        foto: f.foto_url ?? null,
        marco: f.marco,
        xp: f.xp_total,
        nivel: f.rol === 'admin' ? NIVEL_MAXIMO : Math.min(NIVEL_MAXIMO, f.nivel),
        racha: rachaVigente(f.ultima_fecha_cumplida, f.racha_actual),
        rachaMax: f.racha_max,
        activo: Boolean(f.activo),
        suscripcionActiva: f.rol === 'admin' || suscripcionVigente(f)
    };
}

function formatearAdmin(f) {
    return {
        id: f.id,
        nombre: f.nombre,
        correo: f.correo,
        rol: f.rol,
        activo: Boolean(f.activo),
        suscripcionActiva: suscripcionVigente(f),
        nivel: f.nivel,
        xp: f.xp_total,
        racha: rachaVigente(f.ultima_fecha_cumplida, f.racha_actual),
        creadoEn: aIso(f.creado_en)
    };
}

module.exports = { suscripcionVigente, formatear, formatearAdmin };
