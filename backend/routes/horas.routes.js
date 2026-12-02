// Rutas de horas libres: /api/horas
const router = require('express').Router();
const ctrl = require('../controllers/horas.controller');
const { exigirSesion } = require('../middleware/auth');
const { exigirSuscripcion } = require('../middleware/suscripcion');

router.use(exigirSesion, exigirSuscripcion);
router.get('/', ctrl.obtener);
router.put('/', ctrl.definir);

module.exports = router;
