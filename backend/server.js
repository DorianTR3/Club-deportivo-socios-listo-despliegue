require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Ruta al frontend - Asegúrate de que esta ruta sea correcta
const frontendPath = process.env.FRONTEND_PATH || path.join(__dirname, '../frontend');

console.log('Frontend path:', frontendPath);

// Servir archivos estáticos
app.use(express.static(frontendPath));

// Configuración PostgreSQL con mejor logging
const poolConfig = {
  user: process.env.PGUSER || 'admin',
  host: process.env.PGHOST || 'db',
  database: process.env.PGDATABASE || 'club',
  password: process.env.PGPASSWORD || 'admin123',
  port: process.env.PGPORT || 5432,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

console.log('PostgreSQL Config:', {
  user: poolConfig.user,
  host: poolConfig.host,
  database: poolConfig.database,
  port: poolConfig.port,
  // No mostrar password en logs
});

const pool = new Pool(poolConfig);

// Manejo de errores de pool
pool.on('error', (err, client) => {
  console.error('Error inesperado en el pool:', err);
  process.exit(-1);
});

pool.on('connect', () => {
  console.log('✅ Nueva conexión al pool de PostgreSQL');
});

// Verificar conexión a la BD antes de iniciar
async function testConnection() {
  try {
    console.log('🔍 Verificando conexión a PostgreSQL...');
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Conexión exitosa a PostgreSQL');
    console.log('Hora del servidor BD:', result.rows[0]);
    return true;
  } catch (err) {
    console.error('❌ Error al conectar a PostgreSQL:', err.message);
    console.error('Detalles:', err);
    return false;
  }
}

const SALT_ROUNDS = 10;

// =========================
// HEALTH CHECK
// =========================
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'ok',
      message: 'Backend y BD funcionando correctamente',
      timestamp: result.rows[0].now
    });
  } catch (err) {
    console.error('Health check error:', err);
    res.status(500).json({
      status: 'error',
      message: 'Problema con la conexión a la BD',
      error: err.message
    });
  }
});

// =========================
// REGISTRO DE USUARIO
// =========================
app.post('/api/register', async (req, res) => {
  console.log('📝 POST /api/register - Nuevo registro');
  console.log('Body:', JSON.stringify(req.body, null, 2));

  const {
    nombre_completo,
    correo,
    password,
    tipo_socio,
    sexo,
    experiencia,
    membresia_familiar
  } = req.body;

  // Validación básica
  if (!nombre_completo || !correo || !password) {
    console.warn('⚠️ Campos requeridos faltan');
    return res.status(400).json({ error: 'Campos requeridos faltan' });
  }

  try {
    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      console.warn('⚠️ Correo inválido:', correo);
      return res.status(400).json({ error: 'Correo inválido' });
    }

    // Hash de contraseña
    console.log('🔐 Hasheando contraseña...');
    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    const insertText = `
      INSERT INTO usuarios
      (nombre_completo, correo, password_hash, tipo_socio, sexo, experiencia, membresia_familiar)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING id, nombre_completo, correo, fecha_alta
    `;

    const values = [
      nombre_completo,
      correo,
      hash,
      tipo_socio || null,
      sexo || null,
      experiencia || null,
      membresia_familiar || false
    ];

    console.log('💾 Insertando en BD...');
    const result = await pool.query(insertText, values);

    const user = result.rows[0];
    console.log('✅ Usuario registrado correctamente:', user.id);

    return res.status(201).json({
      message: 'Usuario registrado',
      user
    });

  } catch (err) {
    console.error('❌ Error en POST /api/register:', err.message);
    console.error('Error completo:', err);

    if (err.code === '23505') {
      console.warn('⚠️ Correo duplicado');
      return res.status(409).json({ error: 'Correo ya registrado' });
    }

    return res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// =========================
// REGISTRO DE PAGO
// =========================
app.post('/api/pagos', async (req, res) => {
  console.log('💳 POST /api/pagos - Nuevo pago');
  console.log('Body:', JSON.stringify(req.body, null, 2));

  const { usuario_id, monto, metodo, status, referencia } = req.body;

  if (!usuario_id || !monto) {
    console.warn('⚠️ usuario_id o monto faltantes');
    return res.status(400).json({ error: 'usuario_id y monto son requeridos' });
  }

  try {
    const q = `
      INSERT INTO pagos
      (usuario_id, monto, metodo, status, referencia)
      VALUES ($1,$2,$3,$4,$5)
      RETURNING *
    `;

    console.log('💾 Insertando pago en BD...');
    const r = await pool.query(q, [
      usuario_id,
      monto,
      metodo || 'simulado',
      status || 'approved',
      referencia || null
    ]);

    console.log('✅ Pago registrado correctamente:', r.rows[0].id);

    return res.status(201).json({
      message: 'Pago registrado',
      pago: r.rows[0]
    });

  } catch (err) {
    console.error('❌ Error en POST /api/pagos:', err.message);
    console.error('Error completo:', err);

    return res.status(500).json({ 
      error: 'Error interno del servidor',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// =========================
// RUTA PRINCIPAL
// =========================
app.get('/', (req, res) => {
  console.log('GET / - Sirviendo index.html');
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Manejo de rutas no encontradas
app.use((req, res) => {
  console.warn(`⚠️ Ruta no encontrada: ${req.method} ${req.path}`);
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error('❌ Error no manejado:', err);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// =========================
// INICIAR SERVIDOR
// =========================
const PORT = process.env.PORT || 3000;

async function startServer() {
  // Primero verificar la conexión a la BD
  const connected = await testConnection();
  
  if (!connected) {
    console.error('❌ No se pudo conectar a PostgreSQL. Abortando...');
    process.exit(1);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Backend corriendo en puerto ${PORT}`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log('✅ Listo para recibir conexiones\n');
  });
}

startServer();
