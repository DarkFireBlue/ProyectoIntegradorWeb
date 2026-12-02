// Rutas del calendario y Google Calendar: /api/calendario
const router = require('express').Router();
const ctrl = require('../controllers/calendario.controller');
const { exigirSesion } = require('../middleware/auth');
const { exigirSuscripcion } = require('../middleware/suscripcion');

// Público: lo llama el navegador al volver de Google
router.get('/google/callback', ctrl.callbackGoogle);

router.use(exigirSesion, exigirSuscripcion);
router.get('/', ctrl.obtenerMes);
router.get('/google/estado', ctrl.estadoGoogle);
router.get('/google/autorizar', ctrl.autorizarGoogle);
router.post('/google/sincronizar', ctrl.sincronizar);
router.delete('/google', ctrl.desconectar);

module.exports = router;
