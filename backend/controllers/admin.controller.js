// HTTP del panel de administración
const adminService = require('../services/admin.service');
const v = require('../middleware/validar');

async function usuarios(req, res) {
    res.json(await adminService.usuarios());
}

async function cambiarEstadoUsuario(req, res) {
    const activo = v.booleano(req.body?.activo, 'activo');
    res.json(await adminService.cambiarEstadoUsuario(v.id(req.params.id), activo, req.usuario.id));
}

async function misiones(req, res) {
    res.json(await adminService.misiones());
}

async function eliminarMision(req, res) {
    // El motivo es opcional y viaja en el cuerpo del DELETE; se incluye en el correo al dueño de la misión
    const motivo = v.texto(req.body?.motivo, 'motivo', { max: 300, opcional: true });
    await adminService.eliminarMision(v.id(req.params.id), motivo);
    res.status(204).end();
}

module.exports = { usuarios, cambiarEstadoUsuario, misiones, eliminarMision };
