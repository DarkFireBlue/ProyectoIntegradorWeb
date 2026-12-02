// Calendario mensual de días cumplidos y sincronización de esos días con Google Calendar
const completadoModel = require('../models/completado.model');
const googleService = require('./google.service');
const horasModel = require('../models/horas.model');
const { rachaVigente } = require('./gamificacion.service');
const { dos, hoy, sumarDias } = require('./fecha');

async function obtenerMes(fila, anio, mes) {
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const desde = `${anio}-${dos(mes)}-01`;
    const hasta = `${anio}-${dos(mes)}-${dos(ultimoDia)}`;
    const [completados, creadas, horasLibres] = await Promise.all([
        completadoModel.diasEnRango(fila.id, desde, hasta),
        completadoModel.misionesCreadasHasta(fila.id, hasta),
        horasModel.rango(fila.id, desde, hasta)
    ]);
    const totalPorFecha = new Map(completados.map(d => [d.fecha, d.total]));
    const creadasPorFecha = creadas.reduce((mapa, fecha) => mapa.set(fecha, (mapa.get(fecha) ?? 0) + 1), new Map());
    const dias = [];
    for (let dia = 1; dia <= ultimoDia; dia++) {
        const fecha = `${anio}-${dos(mes)}-${dos(dia)}`;
        const total = totalPorFecha.get(fecha) ?? 0;
        const totalMisiones = [...creadasPorFecha.entries()]
            .filter(([creada]) => creada <= fecha)
            .reduce((cantidad, [, cuenta]) => cantidad + cuenta, 0);
        if (total || totalMisiones) dias.push({ fecha, total, maximo: totalMisiones });
    }

    return {
        anio,
        mes,
        dias,
        horasLibres, // [{ fecha, horas }] de los días del mes que el usuario ya configuró
        rachaActual: rachaVigente(fila.ultima_fecha_cumplida, fila.racha_actual),
        rachaMax: fila.racha_max
    };
}

// Sincroniza los días cumplidos de los últimos 30 días
async function sincronizar(fila) {
    const token = await googleService.tokenDeAcceso(fila.id);
    const hasta = hoy();
    const dias = await completadoModel.diasEnRango(fila.id, sumarDias(hasta, -30), hasta);

    let eventosCreados = 0;
    for (const d of dias) {
        if (await googleService.crearEventoDia(token, fila.id, d.fecha)) eventosCreados++;
    }
    return { eventosCreados };
}

module.exports = { obtenerMes, sincronizar };
