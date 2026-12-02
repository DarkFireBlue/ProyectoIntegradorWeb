// Límite simple de peticiones por IP en memoria
const { ErrorHttp } = require('./errores');

function limitar({ max, ventanaMs, mensaje = 'Demasiados intentos. Inténtalo más tarde.' }) {
    const registros = new Map();
    setInterval(() => {
        const ahora = Date.now();
        for (const [k, r] of registros) if (r.vence <= ahora) registros.delete(k);
    }, ventanaMs).unref();

    return (req, res, next) => {
        const ahora = Date.now();
        let r = registros.get(req.ip);
        if (!r || r.vence <= ahora) r = { cuenta: 0, vence: ahora + ventanaMs };
        r.cuenta++;
        registros.set(req.ip, r);
        if (r.cuenta > max) throw new ErrorHttp(429, mensaje);
        next();
    };
}

module.exports = { limitar };
