// Rutas del ranking: /api/ranking
const router = require('express').Router();
const ctrl = require('../controllers/ranking.controller');
const { exigirSesion } = require('../middleware/auth');
const { exigirSuscripcionOAdmin } = require('../middleware/suscripcion');

router.use(exigirSesion, exigirSuscripcionOAdmin);
router.get('/', ctrl.obtener);
router.get('/:id', ctrl.perfil);

module.exports = router;
