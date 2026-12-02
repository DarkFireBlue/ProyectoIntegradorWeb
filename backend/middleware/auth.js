// Revisa el token de sesión, que la cuenta siga activa y el rol del usuario
const { ErrorHttp } = require('./errores');
const authService = require('../services/auth.service');
const usuarioModel = require('../models/usuario.model');

// Deja en req.usuario la fila de la BD; el rol sale de la BD, no del token
async function exigirSesion(req, res, next) {
    const [tipo, credencial] = (req.get('authorization') || '').split(' ');
    if (tipo !== 'Bearer' || !credencial) {
        throw new ErrorHttp(401, 'Debes iniciar sesión para continuar');
    }

    let datos;
    try {
        datos = authService.verificarToken(credencial);
    } catch {
        throw new ErrorHttp(401, 'La sesión no es válida o ya venció');
    }

    const fila = await usuarioModel.buscarPorId(datos.id);
    if (!fila) throw new ErrorHttp(401, 'La cuenta ya no existe');
    if (!fila.activo) throw new ErrorHttp(403, 'Tu cuenta está desactivada');

    req.usuario = fila;
    next();
}

function soloPara(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.usuario.rol)) {
            throw new ErrorHttp(403, 'No tienes permisos para esta operación');
        }
        next();
    };
}

module.exports = { exigirSesion, soloPara };
