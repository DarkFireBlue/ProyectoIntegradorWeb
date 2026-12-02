// HTTP de misiones: listar, crear, editar, eliminar y completar
const misionService = require('../services/mision.service');
const v = require('../middleware/validar');

function leerDatos(body = {}) {
    return {
        titulo: v.texto(body.titulo, 'Título', { max: 100 }),
        descripcion: v.texto(body.descripcion, 'Descripción', { max: 500, opcional: true }),
        dificultad: v.dificultad(body.dificultad)
    };
}

function leerDatosEdicion(body = {}) {
    return {
        titulo: v.texto(body.titulo, 'Título', { max: 100 }),
        descripcion: v.texto(body.descripcion, 'Descripción', { max: 500, opcional: true })
    };
}

async function listar(req, res) {
    res.json(await misionService.listar(req.usuario.id));
}

async function crear(req, res) {
    res.status(201).json(await misionService.crear(req.usuario.id, leerDatos(req.body)));
}

async function editar(req, res) {
    res.json(await misionService.editar(v.id(req.params.id), req.usuario.id, leerDatosEdicion(req.body)));
}

async function eliminar(req, res) {
    await misionService.eliminar(v.id(req.params.id), req.usuario.id);
    res.status(204).end();
}

async function completar(req, res) {
    res.json(await misionService.completar(req.usuario.id, v.id(req.params.id)));
}

module.exports = { listar, crear, editar, eliminar, completar };
