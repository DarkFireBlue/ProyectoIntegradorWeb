// Pool de conexiones MySQL con promesas (los modelos usan await db.query y db.getConnection)
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pphix',
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true // fechas como texto: el código de rachas las compara como 'YYYY-MM-DD'
});

pool.query('SELECT 1')
    .then(() => console.log('Conectado a MySQL'))
    .catch(error => console.error('Error de conexión a MySQL:', error.message));

module.exports = pool;
