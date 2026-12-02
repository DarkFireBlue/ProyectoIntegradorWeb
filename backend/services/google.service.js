// Comunicación con Google (OAuth y Calendar API); el usuario autoriza solo el acceso a sus eventos
const jwt = require('jsonwebtoken');
const { ErrorHttp } = require('../middleware/errores');
const googleModel = require('../models/google.model');
const { sumarDias } = require('./fecha');

const URL_AUTORIZAR = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const PERMISOS = 'https://www.googleapis.com/auth/calendar.events openid email';

function credenciales() {
    const id = process.env.GOOGLE_CLIENT_ID?.trim();
    const secreto = process.env.GOOGLE_CLIENT_SECRET?.trim();
    const redireccion = process.env.GOOGLE_REDIRECT_URI?.trim();
    if (!id || !secreto || !redireccion) throw new ErrorHttp(503, 'Google Calendar no está configurado en el servidor');
    return { id, secreto, redireccion };
}

async function pedirToken(parametros) {
    const r = await fetch(URL_TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(parametros)
    });
    return { ok: r.ok, datos: await r.json().catch(() => ({})) };
}

// El "state" firmado le dice al callback a qué usuario pertenece la autorización
function urlAutorizacion(usuarioId) {
    const c = credenciales();
    const state = jwt.sign({ id: usuarioId, uso: 'google' }, process.env.JWT_SECRET, { expiresIn: '10m' });
    const params = new URLSearchParams({
        client_id: c.id,
        redirect_uri: c.redireccion,
        response_type: 'code',
        scope: PERMISOS,
        access_type: 'offline',
        prompt: 'consent',
        state
    });
    return `${URL_AUTORIZAR}?${params}`;
}

async function conectar(code, state) {
    let usuarioId;
    try {
        const datos = jwt.verify(state, process.env.JWT_SECRET);
        if (datos.uso !== 'google') throw new Error('state de otro tipo');
        usuarioId = datos.id;
    } catch {
        throw new ErrorHttp(400, 'La solicitud de autorización no es válida');
    }

    const c = credenciales();
    const { ok, datos } = await pedirToken({
        code, client_id: c.id, client_secret: c.secreto, redirect_uri: c.redireccion, grant_type: 'authorization_code'
    });
    if (!ok || !datos.refresh_token) throw new ErrorHttp(400, 'Google no entregó la autorización');

    const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${datos.access_token}` }
    }).then(r => r.json()).catch(() => ({}));

    await googleModel.guardar({ usuarioId, correo: info.email || null, refreshToken: datos.refresh_token });
}

async function estado(usuarioId) {
    const fila = await googleModel.obtener(usuarioId);
    return { conectado: Boolean(fila), correoGoogle: fila?.correo_google ?? null };
}

async function tokenDeAcceso(usuarioId) {
    const fila = await googleModel.obtener(usuarioId);
    if (!fila) throw new ErrorHttp(409, 'Conecta primero tu Google Calendar');

    const c = credenciales();
    const { ok, datos } = await pedirToken({
        refresh_token: fila.refresh_token, client_id: c.id, client_secret: c.secreto, grant_type: 'refresh_token'
    });
    if (ok) return datos.access_token;

    if (datos.error === 'invalid_grant') {
        await googleModel.eliminar(usuarioId);
        throw new ErrorHttp(409, 'La autorización de Google venció. Conéctalo de nuevo.');
    }
    throw new ErrorHttp(502, 'No se pudo conectar con Google');
}

// Evento de todo el día con id fijo (usuario + fecha): sincronizar dos veces no duplica
// Devuelve true si lo creó y false si ya existía
async function crearEventoDia(accessToken, usuarioId, fecha) {
    const id = `phi${usuarioId}d${fecha.replace(/-/g, '')}`;
    const url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    const encabezados = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
    const resumen = 'Día completado en Phonova';
    const r = await fetch(url, {
        method: 'POST',
        headers: encabezados,
        body: JSON.stringify({
            id,
            summary: resumen,
            start: { date: fecha },
            end: { date: sumarDias(fecha, 1) }
        })
    });
    if (r.status === 409) {
        const actualizado = await fetch(`${url}/${id}`, {
            method: 'PATCH',
            headers: encabezados,
            body: JSON.stringify({ summary: resumen })
        });
        if (!actualizado.ok) throw new ErrorHttp(502, 'No se pudo actualizar el evento de Google Calendar');
        return false;
    }
    if (!r.ok) throw new ErrorHttp(502, 'Google Calendar rechazó la sincronización');
    return true;
}

async function desconectar(usuarioId) {
    const fila = await googleModel.obtener(usuarioId);
    if (fila) {
        // Revocar es opcional: si falla igual se borra la autorización guardada
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(fila.refresh_token)}`, { method: 'POST' }).catch(() => {});
    }
    await googleModel.eliminar(usuarioId);
}

module.exports = { urlAutorizacion, conectar, estado, tokenDeAcceso, crearEventoDia, desconectar };
