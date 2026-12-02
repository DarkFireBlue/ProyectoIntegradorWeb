// Utilidades de fechas en texto YYYY-MM-DD (hora del servidor)
const dos = n => String(n).padStart(2, '0');

function formato(d) {
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

const hoy = () => formato(new Date());

function sumarDias(fecha, dias) {
    const [a, m, d] = fecha.split('-').map(Number);
    return formato(new Date(a, m - 1, d + dias));
}

const ayer = () => sumarDias(hoy(), -1);

function aIso(valor) {
    if (!valor) return null;
    const fecha = valor instanceof Date ? valor : new Date(String(valor).replace(' ', 'T'));
    return Number.isNaN(fecha.getTime()) ? null : fecha.toISOString();
}

module.exports = { dos, hoy, ayer, sumarDias, aIso };
