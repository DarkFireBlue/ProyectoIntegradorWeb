// El ranking y los perfiles públicos exponen solo datos permitidos; nunca correo ni misiones
const usuarioModel = require('../models/usuario.model');
const completadoModel = require('../models/completado.model');
const insigniaService = require('./insignia.service');
const { formatear } = require('./usuario.service');
const { ErrorHttp } = require('../middleware/errores');

async function obtener(fila, limite) {
    const [top, totalUsuarios] = await Promise.all([
        usuarioModel.topRanking(limite),
        usuarioModel.contarRanking()
    ]);

    const posiciones = top.map((u, i) => ({
        id: u.id,
        posicion: i + 1,
        nombre: u.nombre,
        nivel: u.nivel,
        xp: u.xp_total,
        esYo: u.id === fila.id
    }));
    const miPosicion = fila.rol === 'usuario' ? await usuarioModel.posicionDe(fila) : null;

    return { posiciones, miPosicion, totalUsuarios };
}

async function perfilPublico(id) {
    const fila = await usuarioModel.buscarPorId(id, { foto: true });
    if (!fila || !fila.activo || fila.rol !== 'usuario') {
        throw new ErrorHttp(404, 'Ese perfil no está disponible');
    }

    const estadisticas = await completadoModel.estadisticas(id);
    const insignias = await insigniaService.listar(id, insigniaService.armarMedidas(estadisticas, fila));
    const usuario = formatear(fila);

    return {
        id: usuario.id,
        nombre: usuario.nombre,
        foto: usuario.foto,
        marco: usuario.marco,
        nivel: usuario.nivel,
        xp: usuario.xp,
        racha: usuario.racha,
        insignias: insignias
            .filter(insignia => insignia.desbloqueada)
            .map(({ id: insigniaId, nombre, descripcion }) => ({ id: insigniaId, nombre, descripcion }))
    };
}

module.exports = { obtener, perfilPublico };
