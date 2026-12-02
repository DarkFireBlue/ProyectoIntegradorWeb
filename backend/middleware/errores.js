// Error con código HTTP, ruta no encontrada y manejador global de errores
class ErrorHttp extends Error {
    constructor(status, mensaje, codigo) {
        super(mensaje);
        this.status = status;
        this.codigo = codigo;
    }
}

function noEncontrada(req, res) {
    res.status(404).json({ mensaje: 'Ruta no encontrada' });
}

function manejarErrores(error, req, res, next) {
    if (error instanceof ErrorHttp) {
        return res.status(error.status).json(error.codigo ? { mensaje: error.message, codigo: error.codigo } : { mensaje: error.message });
    }
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ mensaje: 'El cuerpo de la petición no es un JSON válido' });
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ mensaje: 'La petición es demasiado grande' });
    }
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ mensaje: 'Ese dato ya está registrado' });
    }
    console.error('Error no controlado:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor' });
}

module.exports = { ErrorHttp, noEncontrada, manejarErrores };
