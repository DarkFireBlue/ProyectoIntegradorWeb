// Marcos de perfil: catálogo, compra con XP (puede bajar el nivel) y consulta de los que ya tiene el usuario
const db = require('../config/config');
const { ErrorHttp } = require('../middleware/errores');
const marcoModel = require('../models/marco.model');
const usuarioModel = require('../models/usuario.model');
const { CATALOGO, porClave } = require('./catalogo-marcos.service');
const { nivelDesdeXp } = require('./gamificacion.service');
const { formatear } = require('./usuario.service');

async function catalogo(fila) {
    const esAdmin = fila.rol === 'admin'; // la administración los tiene todos sin pagar
    const propios = new Set(await marcoModel.clavesDe(fila.id));
    return {
        xp: fila.xp_total,
        nivel: fila.nivel,
        equipado: fila.marco,
        marcos: CATALOGO.map(m => {
            const comprado = esAdmin || propios.has(m.clave);
            return {
                ...m,
                comprado,
                equipado: fila.marco === m.clave,
                puedeComprar: !comprado && fila.xp_total >= m.costo,
                nivelTrasCompra: comprado ? null : nivelDesdeXp(Math.max(0, fila.xp_total - m.costo)),
                bajaNivel: !comprado && fila.xp_total >= m.costo && nivelDesdeXp(fila.xp_total - m.costo) < fila.nivel
            };
        })
    };
}

// Si la compra te baja de nivel, hay que confirmarlo; así nadie pierde nivel por un clic
async function comprar(usuarioId, clave, confirmar) {
    const marco = porClave(clave);
    if (!marco) throw new ErrorHttp(404, 'Ese marco no está a la venta');

    const con = await db.getConnection();
    let resultado;
    try {
        await con.beginTransaction();
        const antes = await usuarioModel.bloquear(usuarioId, con); // evita doble gasto con dos peticiones a la vez
        if (await marcoModel.tiene(usuarioId, clave, con)) throw new ErrorHttp(409, 'Ya tienes este marco');
        if (antes.xp_total < marco.costo) {
            throw new ErrorHttp(409, `Te faltan ${marco.costo - antes.xp_total} XP para comprar este marco`, 'XP_INSUFICIENTE');
        }

        const xp = antes.xp_total - marco.costo;
        const nivel = nivelDesdeXp(xp);
        if (nivel < antes.nivel && !confirmar) {
            throw new ErrorHttp(409, `Esta compra te bajará del nivel ${antes.nivel} al nivel ${nivel}. ¿Quieres continuar?`, 'CONFIRMAR_PERDIDA_NIVEL');
        }

        await marcoModel.agregar(usuarioId, clave, marco.costo, con);
        await usuarioModel.actualizarXpNivel(usuarioId, xp, nivel, con);
        const fila = await usuarioModel.buscarPorId(usuarioId, { con, foto: true });
        await con.commit();

        resultado = {
            marco: clave,
            costo: marco.costo,
            nivelAnterior: antes.nivel,
            nivelNuevo: nivel,
            bajoNivel: nivel < antes.nivel,
            usuario: formatear(fila)
        };
    } catch (error) {
        await con.rollback();
        if (error.code === 'ER_DUP_ENTRY') throw new ErrorHttp(409, 'Ya tienes este marco');
        throw error;
    } finally {
        con.release();
    }
    return resultado;
}

module.exports = { catalogo, comprar };
