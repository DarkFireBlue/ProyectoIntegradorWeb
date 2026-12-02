// Bloquea con 402 las funciones principales a quien no tenga suscripción vigente
const { ErrorHttp } = require('./errores');
const { suscripcionVigente } = require('../services/usuario.service');

function exigirSuscripcion(req, res, next) {
    if (req.usuario.rol === 'admin') {
        throw new ErrorHttp(403, 'La administración no puede usar esta sección');
    }
    if (!suscripcionVigente(req.usuario)) {
        throw new ErrorHttp(402, 'Necesitas una suscripción activa para continuar');
    }
    next();
}

function exigirSuscripcionOAdmin(req, res, next) {
    if (req.usuario.rol === 'admin') return next();
    return exigirSuscripcion(req, res, next);
}

module.exports = { exigirSuscripcion, exigirSuscripcionOAdmin };
