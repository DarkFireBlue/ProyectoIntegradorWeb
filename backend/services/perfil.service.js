// Perfil completo (usuario, estadísticas, insignias) y edición de nombre, foto y marco
const usuarioModel = require('../models/usuario.model');
const completadoModel = require('../models/completado.model');
const insigniaService = require('./insignia.service');
const { formatear } = require('./usuario.service');
const marcoModel = require('../models/marco.model');
const { ErrorHttp } = require('../middleware/errores');
const { nivelDesdeXp } = require('./gamificacion.service');

async function obtener(usuarioId) {
    const fila = await usuarioModel.buscarPorId(usuarioId, { foto: true });
    if (fila.rol === 'admin') {
        return {
            usuario: { ...formatear(fila), nivel: 10, suscripcionActiva: true },
            estadisticas: { misionesCompletadas: 0, diasCumplidos: 0, rachaMax: 0, xpTotal: fila.xp_total },
            insignias: await insigniaService.paraAdmin(usuarioId)
        };
    }
    const est = await completadoModel.estadisticas(usuarioId);
    const insignias = await insigniaService.listar(usuarioId, insigniaService.armarMedidas(est, fila));

    return {
        usuario: formatear(fila),
        estadisticas: {
            misionesCompletadas: est.completadas,
            diasCumplidos: est.dias,
            rachaMax: fila.racha_max,
            xpTotal: fila.xp_total,
            misionesDificiles: est.dificiles
        },
        insignias
    };
}

async function actualizar(usuarioId, datos) {
    const actual = await usuarioModel.buscarPorId(usuarioId, { foto: true });
    if (actual.rol !== 'admin' && actual.nivel < 6 && datos.foto !== actual.foto_url) {
        throw new ErrorHttp(403, 'Cambiar la foto se desbloquea en el nivel 6');
    }
    if (actual.rol !== 'admin' && nivelDesdeXp(actual.xp_total) < 3 && datos.nombre !== actual.nombre) {
        throw new ErrorHttp(403, 'Cambiar el nombre se desbloquea en el nivel 3');
    }
    // Los marcos ya no dependen del nivel: se compran con XP (ver marco.service). Aquí solo se puede equipar uno propio
    if (actual.rol !== 'admin' && datos.marco !== actual.marco && datos.marco !== 'ninguno'
        && !(await marcoModel.tiene(usuarioId, datos.marco))) {
        throw new ErrorHttp(403, 'Primero debes comprar ese marco con tu XP');
    }
    await usuarioModel.actualizarPerfil(usuarioId, datos);
    return formatear(await usuarioModel.buscarPorId(usuarioId, { foto: true }));
}

module.exports = { obtener, actualizar };
