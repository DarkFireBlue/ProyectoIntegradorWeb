// Revisa los datos que llegan en la petición; si algo está mal lanza un error 400
const { ErrorHttp } = require('./errores');
const { CATALOGO, LEGADO } = require('../services/catalogo-marcos.service');

const DIFICULTADES = ['facil', 'media', 'dificil'];
const MARCOS = ['ninguno', ...LEGADO, ...CATALOGO.map(m => m.clave)];

function malo(mensaje) {
    return new ErrorHttp(400, mensaje);
}

function texto(valor, campo, { min = 1, max = 255, opcional = false } = {}) {
    if (valor === undefined || valor === null) {
        if (opcional) return null;
        throw malo(`El campo "${campo}" es obligatorio.`);
    }
    if (typeof valor !== 'string') throw malo(`El campo "${campo}" debe ser texto.`);
    const limpio = valor.trim();
    if (!limpio) {
        if (opcional) return null;
        throw malo(`El campo "${campo}" no puede estar vacío.`);
    }
    if (limpio.length < min) throw malo(`El campo "${campo}" debe tener al menos ${min} caracteres.`);
    if (limpio.length > max) throw malo(`El campo "${campo}" no puede superar los ${max} caracteres.`);
    return limpio;
}

function correo(valor) {
    const limpio = texto(valor, 'Correo', { max: 120 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) {
        throw malo('El correo debe tener un formato válido (usuario@dominio.com).');
    }
    return limpio;
}

// bcrypt solo usa los primeros 72 bytes, por eso ese tope
function contrasena(valor, minimo = 8) {
    if (typeof valor !== 'string' || valor.length < minimo) {
        throw malo(`La contraseña debe tener al menos ${minimo} caracteres.`);
    }
    if (valor.length > 72) throw malo('La contraseña no puede superar los 72 caracteres.');
    return valor;
}

function dificultad(valor) {
    if (!DIFICULTADES.includes(valor)) throw malo('La dificultad debe ser fácil, media o difícil.');
    return valor;
}

function fechaHora(valor) {
    if (valor === undefined || valor === null || valor === '') return null;
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) {
        throw malo('La fecha programada no es válida.');
    }
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) throw malo('La fecha programada no es válida.');
    return `${valor.replace('T', ' ')}:00`;
}

function marco(valor) {
    if (!MARCOS.includes(valor)) throw malo('El marco seleccionado no existe.');
    return valor;
}

// Acepta imagen en data URL (reducida) o una URL http(s)
function foto(valor) {
    if (valor === undefined || valor === null || valor === '') return null;
    if (typeof valor !== 'string' || valor.length > 2_000_000) throw malo('La foto es demasiado grande.');
    if (!/^(data:image\/(png|jpe?g|webp|gif);base64,|https?:\/\/)/.test(valor)) {
        throw malo('La foto debe ser una imagen válida.');
    }
    return valor;
}

function entero(valor, campo, { min, max, defecto }) {
    if (valor === undefined || valor === '') {
        if (defecto !== undefined) return defecto;
        throw malo(`El campo "${campo}" es obligatorio.`);
    }
    const n = Number(valor);
    if (!Number.isInteger(n) || n < min || n > max) {
        throw malo(`El campo "${campo}" debe ser un número entero entre ${min} y ${max}.`);
    }
    return n;
}

function id(valor) {
    return entero(valor, 'id', { min: 1, max: 2_147_483_647 });
}

function booleano(valor, campo) {
    if (typeof valor !== 'boolean') throw malo(`El campo "${campo}" debe ser verdadero o falso.`);
    return valor;
}

// Fecha YYYY-MM-DD real (rechaza 2026-02-31)
function fecha(valor, campo = 'fecha', { defecto } = {}) {
    if ((valor === undefined || valor === '') && defecto !== undefined) return defecto;
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) throw malo(`El campo "${campo}" debe tener formato AAAA-MM-DD.`);
    const [a, m, d] = valor.split('-').map(Number);
    const f = new Date(a, m - 1, d);
    if (a < 2000 || a > 2100 || f.getFullYear() !== a || f.getMonth() !== m - 1 || f.getDate() !== d) {
        throw malo(`El campo "${campo}" no es una fecha válida.`);
    }
    return valor;
}

// Número (no texto) dentro de un rango; "paso" obliga a múltiplos (p. ej. 0.25 h)
function numero(valor, campo, { min, max, paso }) {
    if (typeof valor !== 'number' || !Number.isFinite(valor)) throw malo(`El campo "${campo}" debe ser un número.`);
    if (valor < min || valor > max) throw malo(`El campo "${campo}" debe estar entre ${min} y ${max}.`);
    if (paso && Math.abs(valor / paso - Math.round(valor / paso)) > 1e-9) throw malo(`El campo "${campo}" debe ser múltiplo de ${paso}.`);
    return valor;
}

module.exports = { texto, correo, contrasena, dificultad, fechaHora, marco, foto, entero, id, booleano, fecha, numero };
