// Panel de administración: gestionar cuentas y misiones registradas
const { ErrorHttp } = require('../middleware/errores');
const usuarioModel = require('../models/usuario.model');
const misionModel = require('../models/mision.model');
const { formatearAdmin } = require('./usuario.service');
const correoService = require('./correo.service');
const { aIso } = require('./fecha');

async function usuarios() {
    return (await usuarioModel.listar()).map(formatearAdmin);
}

async function cambiarEstadoUsuario(id, activo, adminId) {
    if (id === adminId) throw new ErrorHttp(400, 'No puedes desactivar tu propia cuenta');
    if (!(await usuarioModel.buscarPorId(id))) throw new ErrorHttp(404, 'Usuario no encontrado');

    await usuarioModel.cambiarActivo(id, activo);
    return formatearAdmin(await usuarioModel.buscarPorId(id));
}

async function misiones() {
    return (await misionModel.listarTodasConUsuario()).map(m => ({
        id: m.id,
        titulo: m.titulo,
        dificultad: m.dificultad,
        usuarioId: m.usuario_id,
        usuarioNombre: m.usuario_nombre,
        usuarioCorreo: m.usuario_correo,
        creadaEn: aIso(m.creado_en)
    }));
}

async function eliminarMision(id, motivo) {
    const mision = await misionModel.buscarConDueno(id);
    if (!mision) throw new ErrorHttp(404, 'Misión no encontrada');
    if (!(await misionModel.eliminarPorId(id))) throw new ErrorHttp(404, 'Misión no encontrada');
    correoService.misionEliminadaPorAdmin({ correo: mision.usuario_correo, nombre: mision.usuario_nombre }, mision.titulo, motivo);
}

module.exports = { usuarios, cambiarEstadoUsuario, misiones, eliminarMision };
