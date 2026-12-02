// HTTP del ranking
const rankingService = require('../services/ranking.service');
const v = require('../middleware/validar');

async function obtener(req, res) {
    const limite = v.entero(req.query.limite, 'limite', { min: 1, max: 100, defecto: 50 });
    res.json(await rankingService.obtener(req.usuario, limite));
}

async function perfil(req, res) {
    res.json(await rankingService.perfilPublico(v.id(req.params.id)));
}

module.exports = { obtener, perfil };
