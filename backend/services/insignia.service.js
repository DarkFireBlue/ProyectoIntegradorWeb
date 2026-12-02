// Reglas de las insignias: qué se mide, la meta y el icono; se otorgan sin duplicarse
const db = require('../config/config');
const insigniaModel = require('../models/insignia.model');
const { aIso } = require('./fecha');

const CODIGO_ADMIN = 'administrador';

// medida: completadas | dificiles | rachaMax | nivel | habitos
const REGLAS = {
    'Phx in':      { icono: '🖼️', medida: 'completadas', meta: 1 },
    'Phx seg':     { icono: '🖼️', medida: 'completadas', meta: 10 },
    'Phx con':     { icono: '🖼️', medida: 'completadas', meta: 50 },
    'Phix':        { icono: '🖼️', medida: 'completadas', meta: 100 },
    'Phx s':       { icono: '🖼️', medida: 'rachaMax', meta: 3 },
    'Phx ss':      { icono: '🖼️', medida: 'rachaMax', meta: 7 },
    'Phx sss':     { icono: '🖼️', medida: 'rachaMax', meta: 30 },
    'nivel_5':     { icono: '🖼️', medida: 'nivel', meta: 5 },
    'nivel_10':    { icono: '🖼️', medida: 'nivel', meta: 10 },
    'Concimiento': { icono: '🖼️', medida: 'dificiles', meta: 10 },
    'habito_1':    { icono: '🖼️', medida: 'habitos', meta: 1 },
    'habito_3':    { icono: '🖼️', medida: 'habitos', meta: 3 },
    'administrador': { icono: '🖼️', medida: 'admin', meta: 1 }
};

function formatear(insignia, medidas, fechaIso) {
    const regla = REGLAS[insignia.codigo];
    const desbloqueada = Boolean(fechaIso);
    const meta = regla?.meta ?? 1;
    const avance = regla ? (medidas[regla.medida] ?? 0) : 0;
    return {
        id: insignia.id,
        codigo: insignia.codigo,
        nombre: insignia.nombre,
        descripcion: insignia.descripcion,
        icono: regla?.icono ?? '🏅',
        desbloqueada,
        fechaObtencion: fechaIso ?? null,
        progreso: desbloqueada ? meta : Math.min(avance, meta),
        meta
    };
}

function armarMedidas(estadisticas, fila) {
    return {
        completadas: estadisticas.completadas,
        dificiles: estadisticas.dificiles,
        rachaMax: fila.racha_max,
        nivel: fila.nivel,
        habitos: estadisticas.habitos
    };
}

async function listar(usuarioId, medidas) {
    const [todas, propias] = await Promise.all([
        insigniaModel.listarTodas(),
        insigniaModel.listarDeUsuario(usuarioId)
    ]);
    const obtenidas = new Map(propias.map(p => [p.insignia_id, p.fecha_obtenida]));
    return todas.filter(i => i.codigo !== CODIGO_ADMIN).map(i => formatear(i, medidas, aIso(obtenidas.get(i.id))));
}

// Dentro de la transacción de completar: otorga las que ya cumplen la meta y devuelve las nuevas
async function otorgarNuevas(usuarioId, medidas, con) {
    const [todas, propias] = await Promise.all([
        insigniaModel.listarTodas(con),
        insigniaModel.listarDeUsuario(usuarioId, con)
    ]);
    const tenidas = new Set(propias.map(p => p.insignia_id));
    const nuevas = [];

    for (const insignia of todas) {
        const regla = REGLAS[insignia.codigo];
        if (!regla || insignia.codigo === CODIGO_ADMIN || tenidas.has(insignia.id) || (medidas[regla.medida] ?? 0) < regla.meta) continue;
        await insigniaModel.otorgar(usuarioId, insignia.id, con);
        nuevas.push(formatear(insignia, medidas, new Date().toISOString()));
    }
    return nuevas;
}

// Las cuentas admin la reciben (sin duplicarse) y es lo único que muestran en su perfil
async function paraAdmin(usuarioId) {
    const insignia = await insigniaModel.buscarPorCodigo(CODIGO_ADMIN);
    if (!insignia) return [];
    await insigniaModel.otorgar(usuarioId, insignia.id);
    const propia = (await insigniaModel.listarDeUsuario(usuarioId)).find(p => p.insignia_id === insignia.id);
    return [formatear(insignia, {}, aIso(propia?.fecha_obtenida) ?? new Date().toISOString())];
}

module.exports = { armarMedidas, listar, otorgarNuevas, paraAdmin };
