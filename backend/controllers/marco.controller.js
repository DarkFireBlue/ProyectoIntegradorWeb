// HTTP de los marcos: catálogo y compra con XP
const marcoService = require('../services/marco.service');
const v = require('../middleware/validar');

async function catalogo(req, res) {
    res.json(await marcoService.catalogo(req.usuario));
}

async function comprar(req, res) {
    const confirmar = req.body?.confirmar === undefined ? false : v.booleano(req.body.confirmar, 'confirmar');
    res.json(await marcoService.comprar(req.usuario.id, v.texto(req.params.clave, 'clave', { max: 30 }), confirmar));
}

module.exports = { catalogo, comprar };
