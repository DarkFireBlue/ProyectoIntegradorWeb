// HTTP del calendario y de la conexión con Google Calendar
const calendarioService = require('../services/calendario.service');
const googleService = require('../services/google.service');
const v = require('../middleware/validar');

async function obtenerMes(req, res) {
    const ahora = new Date();
    const anio = v.entero(req.query.anio, 'anio', { min: 2000, max: 2100, defecto: ahora.getFullYear() });
    const mes = v.entero(req.query.mes, 'mes', { min: 1, max: 12, defecto: ahora.getMonth() + 1 });
    res.json(await calendarioService.obtenerMes(req.usuario, anio, mes));
}

async function estadoGoogle(req, res) {
    res.json(await googleService.estado(req.usuario.id));
}

async function autorizarGoogle(req, res) {
    res.json({ url: googleService.urlAutorizacion(req.usuario.id) });
}

// Google redirige aquí al navegador (sin token); el resultado se avisa al front por la URL
async function callbackGoogle(req, res) {
    const front = `${process.env.FRONTEND_URL.replace(/\/$/, '')}/calendario`; // la pantalla del calendario lee ?google=conectado|error
    const { code, state, error } = req.query;

    if (error || typeof code !== 'string' || typeof state !== 'string') {
        return res.redirect(`${front}?google=error`);
    }
    try {
        await googleService.conectar(code, state);
        res.redirect(`${front}?google=conectado`);
    } catch (e) {
        console.error('Callback de Google:', e.message);
        res.redirect(`${front}?google=error`);
    }
}

async function sincronizar(req, res) {
    res.json(await calendarioService.sincronizar(req.usuario));
}

async function desconectar(req, res) {
    await googleService.desconectar(req.usuario.id);
    res.status(204).end();
}

module.exports = { obtenerMes, estadoGoogle, autorizarGoogle, callbackGoogle, sincronizar, desconectar };
