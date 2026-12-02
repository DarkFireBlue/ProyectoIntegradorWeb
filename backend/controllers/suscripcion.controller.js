// HTTP de la suscripción: estado, orden de PayPal, captura y cancelación
const suscripcionService = require('../services/suscripcion.service');
const { ErrorHttp } = require('../middleware/errores');
const v = require('../middleware/validar');

// PayPal regresa al usuario a estas URLs: solo se aceptan las del propio front
function urlDelFront(valor, campo) {
    const url = v.texto(valor, campo, { max: 300 });
    // Se compara el origen completo: con startsWith, "http://localhost:4200.sitio-malo.com" también pasaría
    let origen;
    try { origen = new URL(url).origin; } catch { throw new ErrorHttp(400, `La URL de "${campo}" no es válida.`); }
    if (origen !== new URL(process.env.FRONTEND_URL).origin) throw new ErrorHttp(400, `La URL de "${campo}" no es válida.`);
    return url;
}

async function obtener(req, res) {
    res.json(await suscripcionService.obtener(req.usuario));
}

async function crearOrden(req, res) {
    const { urlRetorno, urlCancelacion } = req.body ?? {};
    res.json(await suscripcionService.crearOrden(req.usuario, {
        urlRetorno: urlDelFront(urlRetorno, 'urlRetorno'),
        urlCancelacion: urlDelFront(urlCancelacion, 'urlCancelacion')
    }));
}

async function capturar(req, res) {
    const ordenId = v.texto(req.body?.ordenId, 'ordenId', { max: 64 });
    res.json(await suscripcionService.capturar(req.usuario, ordenId));
}

async function cancelar(req, res) {
    res.json(await suscripcionService.cancelar(req.usuario));
}

module.exports = { obtener, crearOrden, capturar, cancelar };
