-- database/init.sql
CREATE TYPE tipo_socio AS ENUM ('accionista', 'rentista');
CREATE TYPE sexo_tipo AS ENUM ('Hombre', 'Mujer', 'No especificar');

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre_completo VARCHAR(150) NOT NULL,
  correo VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  tipo_socio tipo_socio,
  sexo sexo_tipo,
  experiencia TEXT,
  membresia_familiar BOOLEAN DEFAULT FALSE,
  fecha_alta TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pagos (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
  monto NUMERIC(10,2) NOT NULL,
  metodo VARCHAR(50),
  status VARCHAR(30), -- e.g. pending, approved, failed
  referencia VARCHAR(100),
  fecha TIMESTAMP WITH TIME ZONE DEFAULT now()
);