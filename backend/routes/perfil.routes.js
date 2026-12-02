// Rutas del perfil: /api/perfil
const router = require('express').Router();
const ctrl = require('../controllers/perfil.controller');
const marcos = require('../controllers/marco.controller');
const { exigirSesion } = require('../middleware/auth');
const { exigirSuscripcion } = require('../middleware/suscripcion');

router.use(exigirSesion);
router.get('/', ctrl.obtener);
router.put('/', ctrl.actualizar);
router.get('/marcos', marcos.catalogo);
router.post('/marcos/:clave/comprar', exigirSuscripcion, marcos.comprar);

module.exports = router;
