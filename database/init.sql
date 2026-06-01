-- WarehouseIQ — Esquema PostgreSQL
-- Ejecutar sobre una base de datos vacía: CREATE DATABASE warehouse_iq;

BEGIN;

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  avatar VARCHAR(255),
  reset_token VARCHAR(255),
  reset_token_expiry TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol_id);

CREATE TABLE IF NOT EXISTS categorias (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL UNIQUE,
  descripcion TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_categorias_nombre ON categorias(nombre);

CREATE TABLE IF NOT EXISTS proveedores (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  ruc_nit VARCHAR(50),
  telefono VARCHAR(40),
  email VARCHAR(180),
  direccion TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_proveedores_nombre ON proveedores(nombre);

CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  identificacion VARCHAR(50),
  email VARCHAR(180),
  telefono VARCHAR(40),
  direccion TEXT,
  puntos_fidelizacion INTEGER NOT NULL DEFAULT 0,
  nivel_fidelidad VARCHAR(40) NOT NULL DEFAULT 'Bronce',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clientes_nombre ON clientes(nombre);
CREATE INDEX IF NOT EXISTS idx_clientes_nivel ON clientes(nivel_fidelidad);

CREATE TABLE IF NOT EXISTS reglas_fidelizacion (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  puntos_por_unidad NUMERIC(12,2) NOT NULL DEFAULT 1,
  nivel_minimo VARCHAR(40) NOT NULL,
  nivel_maximo VARCHAR(40) NOT NULL,
  recompensa VARCHAR(255),
  activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ubicaciones (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT,
  zona VARCHAR(80),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ubicaciones_zona ON ubicaciones(zona);

CREATE TABLE IF NOT EXISTS productos (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(80) NOT NULL UNIQUE,
  nombre VARCHAR(200) NOT NULL,
  descripcion TEXT,
  categoria_id INTEGER NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  precio_compra NUMERIC(14,2) NOT NULL DEFAULT 0,
  precio_venta NUMERIC(14,2) NOT NULL DEFAULT 0,
  unidad_medida VARCHAR(30) NOT NULL DEFAULT 'UND',
  stock_actual INTEGER NOT NULL DEFAULT 0,
  stock_minimo INTEGER NOT NULL DEFAULT 0,
  ubicacion_id INTEGER REFERENCES ubicaciones(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_ubicacion ON productos(ubicacion_id);
CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos(nombre);
CREATE INDEX IF NOT EXISTS idx_productos_stock ON productos(stock_actual, stock_minimo);

CREATE TABLE IF NOT EXISTS lotes (
  id SERIAL PRIMARY KEY,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  numero_lote VARCHAR(120) NOT NULL,
  fecha_ingreso DATE NOT NULL DEFAULT CURRENT_DATE,
  fecha_vencimiento DATE,
  cantidad INTEGER NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (producto_id, numero_lote)
);
CREATE INDEX IF NOT EXISTS idx_lotes_producto ON lotes(producto_id);
CREATE INDEX IF NOT EXISTS idx_lotes_vencimiento ON lotes(fecha_vencimiento);

CREATE TABLE IF NOT EXISTS tipos_movimiento (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL UNIQUE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('entrada', 'salida'))
);
CREATE INDEX IF NOT EXISTS idx_tipos_mov_tipo ON tipos_movimiento(tipo);

CREATE TABLE IF NOT EXISTS movimientos (
  id SERIAL PRIMARY KEY,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  lote_id INTEGER REFERENCES lotes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  tipo_movimiento_id INTEGER NOT NULL REFERENCES tipos_movimiento(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  stock_anterior INTEGER NOT NULL,
  stock_nuevo INTEGER NOT NULL,
  proveedor_id INTEGER REFERENCES proveedores(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  cliente_id INTEGER REFERENCES clientes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  observaciones TEXT,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mov_producto ON movimientos(producto_id);
CREATE INDEX IF NOT EXISTS idx_mov_fecha ON movimientos(fecha);
CREATE INDEX IF NOT EXISTS idx_mov_tipo ON movimientos(tipo_movimiento_id);
CREATE INDEX IF NOT EXISTS idx_mov_proveedor ON movimientos(proveedor_id);
CREATE INDEX IF NOT EXISTS idx_mov_cliente ON movimientos(cliente_id);

CREATE TABLE IF NOT EXISTS canjes_fidelizacion (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  puntos_canjeados INTEGER NOT NULL CHECK (puntos_canjeados > 0),
  recompensa VARCHAR(255) NOT NULL,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_canjes_cliente ON canjes_fidelizacion(cliente_id);

CREATE TABLE IF NOT EXISTS alertas (
  id SERIAL PRIMARY KEY,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  tipo VARCHAR(50) NOT NULL,
  mensaje TEXT NOT NULL,
  atendida BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_alertas_producto ON alertas(producto_id);
CREATE INDEX IF NOT EXISTS idx_alertas_atendida ON alertas(atendida);

CREATE TABLE IF NOT EXISTS configuracion (
  id SERIAL PRIMARY KEY,
  clave VARCHAR(120) NOT NULL UNIQUE,
  valor TEXT NOT NULL,
  descripcion TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auditoria (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  accion VARCHAR(120) NOT NULL,
  entidad VARCHAR(120) NOT NULL,
  entidad_id INTEGER,
  datos_anteriores JSONB,
  datos_nuevos JSONB,
  ip VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON auditoria(usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_entidad ON auditoria(entidad, entidad_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_fecha ON auditoria(created_at);

-- Tabla de sesiones para connect-pg-simple
CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR NOT NULL COLLATE "default",
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL,
  CONSTRAINT session_pkey PRIMARY KEY (sid) NOT DEFERRABLE INITIALLY IMMEDIATE
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON session(expire);

COMMIT;
