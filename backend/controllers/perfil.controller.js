// HTTP del perfil: consultar y editar nombre, foto y marco
const perfilService = require('../services/perfil.service');
const v = require('../middleware/validar');

async function obtener(req, res) {
    res.json(await perfilService.obtener(req.usuario.id));
}

async function actualizar(req, res) {
    const { nombre, foto, marco } = req.body ?? {};
    res.json(await perfilService.actualizar(req.usuario.id, {
        nombre: v.texto(nombre, 'Nombre', { min: 2, max: 80 }),
        foto: v.foto(foto),
        marco: v.marco(marco)
    }));
}

module.exports = { obtener, actualizar };
