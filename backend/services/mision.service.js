// CRUD de misiones y la regla central: completar una misión (XP, nivel, rachas, hábito de 21 días e insignias en una transacción)
const db = require('../config/config');
const { ErrorHttp } = require('../middleware/errores');
const misionModel = require('../models/mision.model');
const completadoModel = require('../models/completado.model');
const usuarioModel = require('../models/usuario.model');
const insigniaService = require('./insignia.service');
const correoService = require('./correo.service');
const horasService = require('./horas.service');
const { XP_POR_DIFICULTAD, HORAS_POR_DIFICULTAD, META_HABITO, nivelDesdeXp, calcularRacha, calcularHabito, rachaVigente } = require('./gamificacion.service');
const { formatear: formatearUsuario } = require('./usuario.service');
const { hoy, aIso } = require('./fecha');

function formatear(m) {
    return {
        id: m.id,
        titulo: m.titulo,
        descripcion: m.descripcion,
        dificultad: m.dificultad,
        xp: XP_POR_DIFICULTAD[m.dificultad],
        horasEstimadas: HORAS_POR_DIFICULTAD[m.dificultad],
        completadaHoy: Boolean(m.completada_hoy),
        rachaHabito: rachaVigente(m.ultima_fecha_cumplida, m.racha_habito),
        mejorRacha: m.mejor_racha,
        habitoFormado: Boolean(m.habito_formado_en),
        creadaEn: aIso(m.creado_en)
    };
}

async function obtenerPropia(id, usuarioId) {
    const mision = await misionModel.buscar(id, usuarioId, hoy());
    if (!mision) throw new ErrorHttp(404, 'Misión no encontrada');
    return mision;
}

async function listar(usuarioId) {
    return (await misionModel.listarDeUsuario(usuarioId, hoy())).map(formatear);
}

async function crear(usuarioId, datos) {
    const id = await misionModel.insertar(usuarioId, datos);
    return formatear(await obtenerPropia(id, usuarioId));
}

async function editar(id, usuarioId, datos) {
    await obtenerPropia(id, usuarioId);
    await misionModel.actualizar(id, usuarioId, datos);
    return formatear(await obtenerPropia(id, usuarioId));
}

async function eliminar(id, usuarioId) {
    const mision = await obtenerPropia(id, usuarioId);
    const habitoLogrado = Math.max(mision.racha_habito, mision.mejor_racha) >= META_HABITO;
    if (mision.ultima_fecha_cumplida && !mision.habito_formado_en && !habitoLogrado) {
        throw new ErrorHttp(409, 'No puedes eliminar una misión en progreso hasta completar los 21 días de hábito');
    }
    if (!(await misionModel.eliminar(id, usuarioId))) throw new ErrorHttp(404, 'Misión no encontrada');
}

async function completar(usuarioId, misionId) {
    const con = await db.getConnection();
    let resultado, fila, habito;

    try {
        await con.beginTransaction();
        const hoyTexto = hoy();

        // Se bloquea al usuario primero para que dos peticiones a la vez no ganen XP doble
        const antes = await usuarioModel.bloquear(usuarioId, con);
        const mision = await misionModel.buscar(misionId, usuarioId, hoyTexto, con);
        if (!mision) throw new ErrorHttp(404, 'Misión no encontrada');
        if (mision.completada_hoy) throw new ErrorHttp(409, 'Ya completaste esta misión hoy');

        // Siempre cuenta para hoy: no se puede completar por adelantado
        const fecha = hoyTexto;
        const xpGanada = XP_POR_DIFICULTAD[mision.dificultad];
        await completadoModel.insertar({ misionId, usuarioId, fecha, xp: xpGanada }, con);

        const xp = antes.xp_total + xpGanada;
        const nivel = nivelDesdeXp(xp);
        const racha = calcularRacha({
            racha: antes.racha_actual,
            rachaMax: antes.racha_max,
            ultimaFecha: antes.ultima_fecha_cumplida
        });
        await usuarioModel.actualizarProgreso(usuarioId, {
            xp, nivel, racha: racha.racha, rachaMax: racha.rachaMax, ultimaFecha: fecha
        }, con);

        // Racha propia de la misión: al llegar a 21 días seguidos se forma el hábito
        habito = calcularHabito({
            racha: mision.racha_habito,
            mejorRacha: mision.mejor_racha,
            ultimaFecha: mision.ultima_fecha_cumplida,
            formado: Boolean(mision.habito_formado_en)
        });
        await misionModel.actualizarHabito(misionId, { ...habito, fecha }, con);

        const est = await completadoModel.estadisticas(usuarioId, con);
        const insigniasNuevas = await insigniaService.otorgarNuevas(usuarioId, {
            completadas: est.completadas, dificiles: est.dificiles, rachaMax: racha.rachaMax, nivel, habitos: est.habitos
        }, con);

        fila = await usuarioModel.buscarPorId(usuarioId, { con, foto: true });
        await con.commit();

        resultado = {
            mision: formatear({
                ...mision,
                completada_hoy: 1,
                racha_habito: habito.racha,
                mejor_racha: habito.mejorRacha,
                ultima_fecha_cumplida: fecha,
                habito_formado_en: mision.habito_formado_en || (habito.formadoAhora ? new Date().toISOString() : null)
            }),
            xpGanada,
            usuario: formatearUsuario(fila),
            subioNivel: nivel > antes.nivel,
            nivelAnterior: antes.nivel,
            nivelNuevo: nivel,
            rachaActual: racha.racha,
            rachaIncrementada: racha.incrementada,
            habitoFormado: habito.formadoAhora,
            insigniasNuevas
        };
    } catch (error) {
        await con.rollback();
        if (error.code === 'ER_DUP_ENTRY') throw new ErrorHttp(409, 'Ya completaste esta misión hoy');
        throw error;
    } finally {
        con.release();
    }

    // Los correos salen después de confirmar y sin hacer esperar la respuesta
    // El pastel del día se actualiza con cada misión completada
    resultado.plan = await horasService.plan(usuarioId, hoy());

    resultado.insigniasNuevas.forEach(i => correoService.insigniaNueva(fila, i));
    if (resultado.habitoFormado) correoService.habitoFormado(fila, resultado.mision);
    return resultado;
}

module.exports = { listar, crear, editar, eliminar, completar };
