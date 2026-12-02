// HTTP de sesión: registro, login y datos del usuario actual
const authService = require('../services/auth.service');
const usuarioModel = require('../models/usuario.model');
const { formatear } = require('../services/usuario.service');
const v = require('../middleware/validar');

async function registro(req, res) {
    const { nombre, correo, contrasena } = req.body ?? {};
    const sesion = await authService.registrar({
        nombre: v.texto(nombre, 'Nombre', { min: 2, max: 80 }),
        correo: v.correo(correo),
        contrasena: v.contrasena(contrasena)
    });
    res.status(201).json(sesion);
}

async function login(req, res) {
    const { correo, contrasena } = req.body ?? {};
    res.json(await authService.iniciarSesion({
        correo: v.correo(correo),
        contrasena: v.contrasena(contrasena, 1)
    }));
}

async function olvide(req, res) {
    res.json(await authService.olvideContrasena(v.correo(req.body?.correo)));
}

async function restablecer(req, res) {
    const { token, contrasena } = req.body ?? {};
    res.json(await authService.restablecerContrasena({
        token: v.texto(token, 'token', { max: 1000 }),
        contrasena: v.contrasena(contrasena)
    }));
}

async function yo(req, res) {
    await authService.notificarRachaPerdida(req.usuario.id);
    res.json(formatear(await usuarioModel.buscarPorId(req.usuario.id, { foto: true })));
}

module.exports = { registro, login, olvide, restablecer, yo };
