//Carga el .env, activa cors y JSON , monta las 8 rutas bajo /api/..., conecta el manejador de errores y arranca el servidor en el puerto 3000
process.env.TZ = process.env.TZ || 'America/Mexico_City'; // los días (rachas, recordatorios) no se calculan correctamente si no se establece la zona horaria
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const { noEncontrada, manejarErrores } = require('./middleware/errores');
const recordatorios = require('./services/recordatorio.service');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/sesion', require('./routes/sesion.routes'));
app.use('/api/suscripcion', require('./routes/suscripcion.routes'));
app.use('/api/misiones', require('./routes/mision.routes'));
app.use('/api/perfil', require('./routes/perfil.routes'));
app.use('/api/ranking', require('./routes/ranking.routes'));
app.use('/api/calendario', require('./routes/calendario.routes'));
app.use('/api/horas', require('./routes/horas.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

app.use(noEncontrada);
app.use(manejarErrores);

const puerto = process.env.PORT || 3000;
app.listen(puerto, () => {
    console.log(`Servidor ejecutándose en http://localhost:${puerto}`);
    recordatorios.iniciar();
});