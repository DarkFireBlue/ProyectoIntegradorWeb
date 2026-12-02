// Tareas diarias por correo: a la tarde, las misiones sin completar; por la mañana, el aviso de racha o hábito perdido
const misionModel = require('../models/mision.model');
const usuarioModel = require('../models/usuario.model');
const correoService = require('./correo.service');
const { hoy, sumarDias } = require('./fecha');

let ultimoRecordatorio = null;
let ultimoAvisoRacha = null;

async function enviarRecordatorios() {
    const filas = await misionModel.pendientesDeHoy(hoy());
    const porUsuario = new Map();

    for (const f of filas) {
        if (!porUsuario.has(f.usuario_id)) porUsuario.set(f.usuario_id, { correo: f.correo, nombre: f.nombre, titulos: [] });
        porUsuario.get(f.usuario_id).titulos.push(f.titulo);
    }
    for (const u of porUsuario.values()) await correoService.recordatorio(u, u.titulos);
}

// Quien cumplió por última vez anteayer ya falló ayer: se le avisa una sola vez (mañana, ese dato ya será de hace 3 días)
async function avisarRachasPerdidas() {
    const anteayer = sumarDias(hoy(), -2);
    const [rachas, habitos] = await Promise.all([usuarioModel.rachasPerdidas(anteayer), misionModel.habitosPerdidos(anteayer)]);

    const porUsuario = new Map();
    for (const r of rachas) porUsuario.set(r.id, { correo: r.correo, nombre: r.nombre, racha: r.racha_actual, habitos: [] });

    // Un hábito perdido solo se avisa si el usuario tiene suscripción vigente (mismo criterio que las rachas)
    const vigentes = new Map((await usuarioModel.vigentesEntre([...new Set(habitos.map(h => h.usuario_id))])).map(u => [u.id, u]));
    for (const h of habitos) {
        const u = vigentes.get(h.usuario_id);
        if (!u) continue;
        if (!porUsuario.has(u.id)) porUsuario.set(u.id, { correo: u.correo, nombre: u.nombre, racha: 0, habitos: [] });
        porUsuario.get(u.id).habitos.push({ titulo: h.titulo, dias: h.racha_habito });
    }
    for (const u of porUsuario.values()) await correoService.rachaPerdida(u, u.racha, u.habitos);
}

// Revisa cada minuto si ya es la hora; cada envío ocurre una vez al día (si el servidor se reinicia esa hora podría repetirse)
function iniciar() {
    const horaRecordatorio = Number(process.env.HORA_RECORDATORIO ?? 20);
    const horaAviso = Number(process.env.HORA_AVISO_RACHA ?? 9);

    setInterval(async () => {
        const ahora = new Date().getHours();
        try {
            if (ahora === horaRecordatorio && ultimoRecordatorio !== hoy()) {
                ultimoRecordatorio = hoy();
                await enviarRecordatorios();
            }
            if (ahora === horaAviso && ultimoAvisoRacha !== hoy()) {
                ultimoAvisoRacha = hoy();
                await avisarRachasPerdidas();
            }
        } catch (error) {
            console.error('Error en los avisos por correo:', error.message);
        }
    }, 60 * 1000);
}

module.exports = { iniciar, avisarRachasPerdidas };
