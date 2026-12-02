// Registro, inicio de sesión y tokens JWT
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ErrorHttp } = require('../middleware/errores');
const usuarioModel = require('../models/usuario.model');
const { formatear } = require('./usuario.service');
const correoService = require('./correo.service');
const { ayer } = require('./fecha');

// El campo "uso" evita que otros tokens firmados con el mismo secreto sirvan como sesión
function emitirToken(fila) {
    return jwt.sign({ id: fila.id, rol: fila.rol, uso: 'sesion' }, process.env.JWT_SECRET, { expiresIn: '8h' });
}

function verificarToken(token) {
    const datos = jwt.verify(token, process.env.JWT_SECRET);
    if (datos.uso !== 'sesion') throw new Error('Token de otro tipo');
    return datos;
}

function sesion(fila) {
    return { token: emitirToken(fila), usuario: formatear(fila) };
}

async function notificarRachaPerdida(usuarioId) {
    const fila = await usuarioModel.buscarPorId(usuarioId);
    const limiteRacha = ayer();
    if (!fila || !fila.activo || fila.rol !== 'usuario' || !fila.vigente ||
        fila.racha_actual <= 0 || !fila.ultima_fecha_cumplida || fila.ultima_fecha_cumplida >= limiteRacha) {
        return;
    }

    if (await usuarioModel.marcarRachaPerdida(usuarioId, fila.racha_actual, fila.ultima_fecha_cumplida)) {
        await correoService.rachaPerdida(fila, fila.racha_actual, []);
    }
}

async function registrar({ nombre, correo, contrasena }) {
    if (await usuarioModel.buscarPorCorreo(correo)) {
        throw new ErrorHttp(409, 'El correo ya está registrado');
    }
    const passwordHash = await bcrypt.hash(contrasena, 10);
    await usuarioModel.insertar({ nombre, correo, passwordHash });

    const fila = await usuarioModel.buscarPorCorreo(correo);
    correoService.bienvenida(fila);
    return sesion(fila);
}

async function iniciarSesion({ correo, contrasena }) {
    const fila = await usuarioModel.buscarPorCorreo(correo);
    if (!fila || !(await bcrypt.compare(contrasena, fila.password_hash))) {
        throw new ErrorHttp(401, 'Correo o contraseña incorrectos');
    }
    if (!fila.activo) throw new ErrorHttp(403, 'Tu cuenta está desactivada');
    await notificarRachaPerdida(fila.id);
    return sesion(fila);
}

// El token de restablecer lleva una huella de la contraseña actual: en cuanto se cambia, el enlace deja de servir (un solo uso)
const huella = hash => crypto.createHash('sha256').update(hash).digest('hex').slice(0, 16);
const ENLACE_INVALIDO = 'El enlace no es válido o ya venció. Pide uno nuevo.';

// Siempre responde lo mismo, exista o no el correo, para no revelar quién tiene cuenta
async function olvideContrasena(correo) {
    const fila = await usuarioModel.buscarPorCorreo(correo);
    if (fila && fila.activo) {
        const token = jwt.sign({ id: fila.id, uso: 'reset', h: huella(fila.password_hash) }, process.env.JWT_SECRET, { expiresIn: '1h' });
        const enlace = `${process.env.FRONTEND_URL.replace(/\/$/, '')}/restablecer?token=${encodeURIComponent(token)}`;
        correoService.restablecer(fila, enlace);
    }
    return { mensaje: 'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña. Vence en 1 hora.' };
}

async function restablecerContrasena({ token, contrasena }) {
    let datos;
    try {
        datos = jwt.verify(token, process.env.JWT_SECRET);
        if (datos.uso !== 'reset') throw new Error('Token de otro tipo');
    } catch {
        throw new ErrorHttp(400, ENLACE_INVALIDO);
    }
    const fila = await usuarioModel.buscarPorId(datos.id);
    if (!fila || !fila.activo || datos.h !== huella(fila.password_hash)) throw new ErrorHttp(400, ENLACE_INVALIDO);

    await usuarioModel.actualizarPassword(fila.id, await bcrypt.hash(contrasena, 10));
    correoService.contrasenaCambiada(fila);
    return { mensaje: 'Tu contraseña se actualizó. Ya puedes iniciar sesión.' };
}

module.exports = {
    emitirToken, verificarToken, registrar, iniciarSesion, olvideContrasena,
    restablecerContrasena, notificarRachaPerdida
};
