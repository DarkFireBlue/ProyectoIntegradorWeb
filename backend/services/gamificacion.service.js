// Reglas del juego: XP por dificultad, niveles (100 × n XP por nivel) y racha de días
const { hoy, ayer } = require('./fecha');

const XP_POR_DIFICULTAD = { facil: 10, media: 20, dificil: 30 };
// Horas que suele tomar una misión según su dificultad (ajustables aquí; el plan de horas libres se calcula con esto)
const HORAS_POR_DIFICULTAD = { facil: 1 / 6, media: 1, dificil: 3 };
const NIVEL_MAXIMO = 10;
const META_HABITO = 21; // días seguidos con la misma misión para formar un hábito

// XP total necesaria para llegar al nivel n
const xpAcumulada = n => 50 * n * (n - 1);

function nivelDesdeXp(xp) {
    let nivel = 1;
    while (nivel < NIVEL_MAXIMO && xp >= xpAcumulada(nivel + 1)) nivel++;
    return nivel;
}

// La racha se muestra en 0 si ya pasó un día sin completar misiones
function rachaVigente(ultimaFecha, racha) {
    return ultimaFecha && ultimaFecha >= ayer() ? racha : 0;
}

function calcularRacha({ racha, rachaMax, ultimaFecha }) {
    const vigente = rachaVigente(ultimaFecha, racha);
    if (ultimaFecha === hoy()) {
        return { racha: vigente, rachaMax: Math.max(rachaMax, vigente), incrementada: false };
    }
    const nueva = vigente + 1;
    return { racha: nueva, rachaMax: Math.max(rachaMax, nueva), incrementada: true };
}

// Racha de una misión (hábito): se rompe si pasa un día sin cumplirla; se forma al llegar a la meta
function calcularHabito({ racha, mejorRacha, ultimaFecha, formado }) {
    const nueva = rachaVigente(ultimaFecha, racha) + 1;
    return { racha: nueva, mejorRacha: Math.max(mejorRacha, nueva), formadoAhora: !formado && nueva >= META_HABITO };
}

// completados solo guarda la XP ganada, y cada dificultad tiene una XP distinta: de ahí sale la dificultad
function horasPorXp(xp) {
    const dif = Object.keys(XP_POR_DIFICULTAD).find(d => XP_POR_DIFICULTAD[d] === Number(xp));
    return dif ? HORAS_POR_DIFICULTAD[dif] : 0;
}

module.exports = { XP_POR_DIFICULTAD, HORAS_POR_DIFICULTAD, horasPorXp, NIVEL_MAXIMO, META_HABITO, xpAcumulada, nivelDesdeXp, rachaVigente, calcularRacha, calcularHabito };
