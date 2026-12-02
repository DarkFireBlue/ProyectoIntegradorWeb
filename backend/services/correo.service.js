// Correos automáticos con Nodemailer
const nodemailer = require('nodemailer');
const fs = require('node:fs');
const path = require('node:path');
const { META_HABITO } = require('./gamificacion.service');

let transporte;

function obtenerTransporte() {
    if (transporte) return transporte;

    const {
        SMTP_HOST,
        SMTP_PORT,
        SMTP_SECURE,
        SMTP_USER,
        SMTP_PASS,
        GMAIL_USER,
        GMAIL_APP_PASSWORD
    } = process.env;

    if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
        const port = Number(SMTP_PORT || 587);
        const secure = SMTP_SECURE === 'true' || port === 465;
        transporte = nodemailer.createTransport({
            host: SMTP_HOST.trim(),
            port,
            secure,
            auth: { user: SMTP_USER.trim(), pass: SMTP_PASS }
        });
        return transporte;
    }

    if (GMAIL_USER && GMAIL_APP_PASSWORD) {
        transporte = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: GMAIL_USER.trim(), pass: GMAIL_APP_PASSWORD }
        });
        return transporte;
    }

    return null;
}

// Evita que un nombre con < o & rompa el HTML del correo
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function plantilla(titulo, contenido) {
    return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #eee;border-radius:12px">
        <h2 style="color:#e8590c;margin-top:0">${esc(titulo)}</h2>${contenido}
        <p style="color:#999;font-size:12px;margin-bottom:0">Phonova · Convierte tus hábitos en misiones</p></div>`;
}

async function enviar(para, asunto, titulo, contenido, adjuntos = []) {
    const t = obtenerTransporte();
    if (!t) return console.warn(`Correo omitido (Nodemailer SMTP mal configurado): ${asunto}`);
    const remitente = process.env.SMTP_FROM || process.env.SMTP_USER || process.env.GMAIL_USER;
    try {
        await t.sendMail({
            from: `"Phonova" <${remitente}>`, to: para, subject: asunto,
            html: plantilla(titulo, contenido), attachments: adjuntos
        });
    } catch (error) {
        console.error('No se pudo enviar el correo:', error.message);
    }
}

const bienvenida = f =>
    enviar(f.correo, '¡Bienvenido a Phonova!', `¡Hola, ${f.nombre}!`,
        '<p>Tu cuenta está lista. Recuerda Persiste y consigue a lo grande</p>');

const recordatorio = (f, titulos) =>
    enviar(f.correo, 'Tienes misiones pendientes hoy', `Hola, ${f.nombre}`,
        `<p>Hoy aún te faltan estas misiones. ¡Mantén tu racha!</p><ul>${titulos.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`);

const insigniaNueva = (f, insignia) => {
    const imagen = `insignia-${insignia.id}.png`;
    const cid = `insignia-${insignia.id}@phonova`;
    const rutaInsignia = path.join(__dirname, '../../public/insignias', `${insignia.id}.png`);
    const rutaRespaldo = path.join(__dirname, '../../public/iconos/2_trofeo.png');
    const existeInsignia = fs.existsSync(rutaInsignia);
    if (!existeInsignia) {
        console.warn(`No se encontró la imagen de la insignia ${insignia.id}; se usará el símbolo de trofeo.`);
    }
    return enviar(f.correo, `Nueva insignia: ${insignia.nombre}`, '¡Desbloqueaste una insignia!',
        `<table role="presentation" align="center" width="116" cellpadding="0" cellspacing="0" bgcolor="#000000" style="background-color:#000000;border-radius:12px">
           <tr><td align="center" bgcolor="#000000" style="background-color:#000000;padding:8px">
             <img src="cid:${cid}" alt="${esc(insignia.nombre)}" width="100" height="100" style="display:block;width:100px;height:100px;object-fit:contain;margin:auto;background-color:#000000">
           </td></tr>
         </table>
         <p><strong>${esc(insignia.nombre)}</strong><br>${esc(insignia.descripcion)}</p>`,
        [{
            filename: imagen,
            path: existeInsignia ? rutaInsignia : rutaRespaldo,
            cid,
            contentType: 'image/png',
            contentDisposition: 'inline'
        }]);
};

const habitoFormado = (f, mision) =>
    enviar(f.correo, `¡Formaste un hábito: ${mision.titulo}!`, '¡Hábito formado!',
        `<p style="font-size:40px;margin:8px 0">🌟</p><p>Llevas <strong>${META_HABITO} días seguidos</strong> con «${esc(mision.titulo)}». ¡Eso ya es un hábito!</p>`);

const pagoConfirmado = (f, monto, moneda) =>
    enviar(f.correo, 'Pago confirmado', 'Pago confirmado',
        `<p>Recibimos tu pago de <strong>$${Number(monto).toFixed(2)} ${esc(moneda)}</strong>. Tu suscripción mensual ya está activa.</p>`);

const fechaLarga = iso => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' });

const boton = (enlace, texto) =>
    `<p style="margin:24px 0"><a href="${esc(enlace)}" style="background:#e8590c;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${esc(texto)}</a></p>`;

const restablecer = (f, enlace) =>
    enviar(f.correo, 'Restablece tu contraseña', 'Restablecer contraseña',
        `<p>Hola, ${esc(f.nombre)}. Recibimos una solicitud para cambiar tu contraseña.</p>${boton(enlace, 'Crear nueva contraseña')}
         <p style="color:#666;font-size:13px">El enlace vence en 1 hora y solo sirve una vez. Si no lo pediste, ignora este correo: tu contraseña no cambia.</p>
         <p style="color:#999;font-size:12px;word-break:break-all">Si el botón no funciona, copia este enlace: ${esc(enlace)}</p>`);

const contrasenaCambiada = f =>
    enviar(f.correo, 'Tu contraseña se cambió', 'Contraseña actualizada',
        `<p>Hola, ${esc(f.nombre)}. Tu contraseña se cambió correctamente.</p>
         <p style="color:#666;font-size:13px">Si no fuiste tú, restablécela de nuevo desde «Olvidé mi contraseña» y avísanos.</p>`);

const suscripcionCancelada = (f, fechaFin) =>
    enviar(f.correo, 'Cancelaste tu suscripción', 'Suscripción cancelada',
        `<p>Hola, ${esc(f.nombre)}. Cancelamos tu suscripción y no se te volverá a cobrar.</p>
         ${fechaFin ? `<p>Seguirás teniendo acceso hasta el <strong>${esc(fechaLarga(fechaFin))}</strong>.</p>` : ''}
         <p>Tu progreso (XP, nivel, insignias y marcos) se queda guardado por si decides volver.</p>`);

// Cuando la administración elimina una misión de otro jugador
const misionEliminadaPorAdmin = (f, titulo, motivo) =>
    enviar(f.correo, 'Un administrador eliminó una de tus misiones', 'Misión eliminada',
        `<p>Hola, ${esc(f.nombre)}. Un administrador eliminó tu misión «${esc(titulo)}».</p>
         ${motivo ? `<p><strong>Motivo:</strong> ${esc(motivo)}</p>` : ''}
         <p style="color:#666;font-size:13px">Puedes crear una nueva cuando quieras. Si crees que fue un error, responde a este correo.</p>`);

// Se cumplió un día sin completar misiones: se perdió la racha y/o el avance de algún hábito
const rachaPerdida = (f, racha, habitos) =>
    enviar(f.correo, 'Perdiste tu racha', 'Ayer no completaste tus misiones',
        `${racha ? `<p>Se terminó tu racha de <strong>${racha} ${racha === 1 ? 'día' : 'días'}</strong>.</p>` : ''}
         ${habitos.length ? `<p>También se reinició el avance de estos hábitos:</p><ul>${habitos.map(h => `<li>${esc(h.titulo)} (llevabas ${h.dias} ${h.dias === 1 ? 'día' : 'días'})</li>`).join('')}</ul>` : ''}
         <p>Pasa a completar una misión hoy y empieza una racha nueva. ¡Tú puedes!</p>`);

module.exports = {
    bienvenida, recordatorio, insigniaNueva, habitoFormado, pagoConfirmado,
    restablecer, contrasenaCambiada, suscripcionCancelada, misionEliminadaPorAdmin, rachaPerdida
};
