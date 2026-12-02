// Plan de horas del día: horas libres declaradas vs. lo que toman las misiones
const horasModel = require('../models/horas.model');
const { HORAS_POR_DIFICULTAD, horasPorXp } = require('./gamificacion.service');
const { hoy } = require('./fecha');

const r2 = n => Math.round(n * 100) / 100;

async function plan(usuarioId, fecha) {
    const [libres, hechas, pendientes] = await Promise.all([
        horasModel.obtener(usuarioId, fecha),
        horasModel.completadasDelDia(usuarioId, fecha),
        horasModel.pendientesDelDia(usuarioId, fecha)
    ]);

    const esHoyOFuturo = fecha >= hoy();
    const listaPendientes = esHoyOFuturo
        ? pendientes.map(m => ({ id: m.id, titulo: m.titulo, dificultad: m.dificultad, horas: HORAS_POR_DIFICULTAD[m.dificultad] }))
        : []; // un día pasado ya no se puede completar

    const horasLibres = libres ?? 0;
    const completadas = r2(hechas.reduce((t, h) => t + horasPorXp(h.xp) * h.cantidad, 0));
    const porHacer = r2(listaPendientes.reduce((t, m) => t + m.horas, 0));
    const comprometidas = r2(completadas + porHacer);

    // Sobrantes = libres que no ocupa ninguna misión; exceso = misiones que no caben en las horas declaradas
    const sobrantes = r2(Math.max(0, horasLibres - comprometidas));
    const exceso = r2(Math.max(0, comprometidas - horasLibres));
    const diaCompleto = fecha === hoy() && listaPendientes.length === 0 && completadas > 0;

    return {
        fecha,
        definido: libres !== null, // false = el usuario aún no dice cuántas horas libres tiene ese día
        horasLibres,
        horasCompletadas: completadas,
        horasPendientes: porHacer,
        horasSobrantes: sobrantes,
        horasExceso: exceso,
        diaCompleto,
        // Terminó todo lo de hoy y le quedaron horas libres
        completoAntes: libres !== null && diaCompleto && sobrantes > 0,
        misionesCompletadas: hechas.reduce((t, h) => t + h.cantidad, 0),
        misionesPendientes: listaPendientes,
        // Rebanadas listas para el pastel (el total es lo libre, o lo comprometido si no caben)
        segmentos: [
            { clave: 'completadas', horas: completadas },
            { clave: 'pendientes', horas: porHacer },
            { clave: 'libre', horas: sobrantes }
        ]
    };
}

async function definir(usuarioId, fecha, horas) {
    await horasModel.guardar(usuarioId, fecha, horas);
    return plan(usuarioId, fecha);
}

module.exports = { plan, definir };
