// Rutas del panel de administración: /api/admin
const router = require('express').Router();
const ctrl = require('../controllers/admin.controller');
const { exigirSesion, soloPara } = require('../middleware/auth');

router.use(exigirSesion, soloPara('admin'));
router.get('/usuarios', ctrl.usuarios);
router.patch('/usuarios/:id', ctrl.cambiarEstadoUsuario);
router.get('/misiones', ctrl.misiones);
router.delete('/misiones/:id', ctrl.eliminarMision);

module.exports = router;
