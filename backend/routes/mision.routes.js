// Rutas de misiones: /api/misiones
const router = require('express').Router();
const ctrl = require('../controllers/mision.controller');
const { exigirSesion } = require('../middleware/auth');
const { exigirSuscripcion } = require('../middleware/suscripcion');

router.use(exigirSesion, exigirSuscripcion);
router.get('/', ctrl.listar);
router.post('/', ctrl.crear);
router.put('/:id', ctrl.editar);
router.delete('/:id', ctrl.eliminar);
router.post('/:id/completar', ctrl.completar);

module.exports = router;
