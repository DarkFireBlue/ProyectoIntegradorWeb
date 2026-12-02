// Rutas de sesión: /api/sesion
const router = require('express').Router();
const ctrl = require('../controllers/sesion.controller');
const { exigirSesion } = require('../middleware/auth');
const { limitar } = require('../middleware/limitar');

router.post('/registro', ctrl.registro);
router.post('/login', ctrl.login);
router.post('/olvide', limitar({ max: 5, ventanaMs: 15 * 60 * 1000 }), ctrl.olvide);
router.post('/restablecer', limitar({ max: 10, ventanaMs: 15 * 60 * 1000 }), ctrl.restablecer);
router.get('/yo', exigirSesion, ctrl.yo);

module.exports = router;
