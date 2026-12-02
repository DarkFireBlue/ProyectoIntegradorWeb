// HTTP de las horas libres: consultar el plan de un día y fijar las horas libres de ese día
const horasService = require('../services/horas.service');
const v = require('../middleware/validar');
const { hoy } = require('../services/fecha');

async function obtener(req, res) {
    res.json(await horasService.plan(req.usuario.id, v.fecha(req.query.fecha, 'fecha', { defecto: hoy() })));
}

async function definir(req, res) {
    const fecha = v.fecha(req.body?.fecha, 'fecha', { defecto: hoy() });
    const horas = v.numero(req.body?.horas, 'horas', { min: 0, max: 24, paso: 0.25 });
    res.json(await horasService.definir(req.usuario.id, fecha, horas));
}

module.exports = { obtener, definir };
