// Suscripción mensual: estado, pago con PayPal (la cuenta se activa solo si PayPal confirma) y cancelación
const { ErrorHttp } = require('../middleware/errores');
const usuarioModel = require('../models/usuario.model');
const pagoModel = require('../models/pago.model');
const paypalService = require('./paypal.service');
const correoService = require('./correo.service');
const { suscripcionVigente, formatear } = require('./usuario.service');
const { aIso } = require('./fecha');

const PRECIO = 299;
const MONEDA = 'MXN';

// Acceso: 1 mes desde el último pago confirmado; si se cancela, el acceso dura hasta esa fecha
async function obtener(fila) {
    let estado;
    if (!fila.ultimo_pago) {
        estado = (await pagoModel.hayPendiente(fila.id)) ? 'pendiente' : 'sin_suscripcion';
    } else if (suscripcionVigente(fila)) {
        estado = fila.suscripcion_estado === 'cancelada' ? 'cancelada' : 'activa';
    } else {
        estado = 'vencida';
    }
    return {
        estado,
        precio: PRECIO,
        moneda: MONEDA,
        fechaInicio: aIso(fila.ultimo_pago),
        fechaFin: aIso(fila.fecha_fin),
        renovacionAutomatica: false
    };
}

async function crearOrden(fila, urls) {
    if (suscripcionVigente(fila) && fila.suscripcion_estado === 'activa') {
        throw new ErrorHttp(409, 'Ya tienes una suscripción activa');
    }
    const orden = await paypalService.crearOrden({ monto: PRECIO, moneda: MONEDA, ...urls });
    await pagoModel.insertar({ usuarioId: fila.id, ordenId: orden.ordenId, monto: PRECIO, moneda: MONEDA });
    return orden;
}

async function capturar(fila, ordenId) {
    const pago = await pagoModel.buscarPorOrden(ordenId);
    if (!pago || pago.usuario_id !== fila.id) throw new ErrorHttp(404, 'Orden de pago no encontrada');

    const aprobado = async mensaje => ({
        estado: 'APROBADO',
        mensaje,
        usuario: formatear(await usuarioModel.buscarPorId(fila.id, { foto: true }))
    });

    if (pago.estado === 'confirmado') return aprobado('Tu suscripción ya estaba activa.');

    const r = await paypalService.capturarOrden(ordenId);

    if (r.estado === 'APROBADO') {
        // El monto cobrado debe coincidir con el de la orden que se creó
        if (r.monto !== Number(pago.monto) || r.moneda !== pago.moneda) {
            await pagoModel.actualizarEstado(pago.id, 'fallido');
            return { estado: 'RECHAZADO', mensaje: 'El monto del pago no coincide con la suscripción.', usuario: null };
        }
        await pagoModel.actualizarEstado(pago.id, 'confirmado');
        await usuarioModel.actualizarSuscripcion(fila.id, 'activa');
        correoService.pagoConfirmado(fila, pago.monto, pago.moneda);
        return aprobado('¡Pago confirmado! Tu suscripción ya está activa.');
    }

    if (r.estado === 'PENDIENTE') {
        return { estado: 'PENDIENTE', mensaje: 'Tu pago está en revisión. Te avisaremos por correo cuando se confirme.', usuario: null };
    }

    await pagoModel.actualizarEstado(pago.id, 'fallido');
    return { estado: 'RECHAZADO', mensaje: 'PayPal no pudo completar el pago. Inténtalo de nuevo.', usuario: null };
}

async function cancelar(fila) {
    if (!suscripcionVigente(fila)) throw new ErrorHttp(409, 'No tienes una suscripción activa');
    await usuarioModel.actualizarSuscripcion(fila.id, 'cancelada');
    const estado = await obtener(await usuarioModel.buscarPorId(fila.id));
    correoService.suscripcionCancelada(fila, estado.fechaFin);
    return estado;
}

module.exports = { obtener, crearOrden, capturar, cancelar };
