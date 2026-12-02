// Rutas de suscripción: /api/suscripcion (no piden suscripción vigente, porque aquí se paga)
const router = require('express').Router();
const ctrl = require('../controllers/suscripcion.controller');
const { exigirSesion } = require('../middleware/auth');

router.use(exigirSesion);
router.get('/', ctrl.obtener);
router.post('/orden', ctrl.crearOrden);
router.post('/capturar', ctrl.capturar);
router.post('/cancelar', ctrl.cancelar);

module.exports = router;
