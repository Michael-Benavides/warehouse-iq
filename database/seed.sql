-- WarehouseIQ — Datos iniciales
-- Contraseña admin: Admin123! (bcrypt salt 12 generado en seed desde app o aquí pre-hash)
-- Hash bcrypt para 'Admin123!' (12 rounds) — generado de forma estable para demo:
BEGIN;

INSERT INTO roles (nombre, descripcion) VALUES
  ('administrador', 'Acceso total al sistema'),
  ('operador', 'Operaciones de inventario sin administración')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO categorias (nombre, descripcion, activo) VALUES
  ('Electrónicos', 'Componentes y equipos electrónicos', TRUE),
  ('Herramientas', 'Herramientas manuales y eléctricas', TRUE),
  ('Insumos', 'Materiales de consumo', TRUE),
  ('Perecederos', 'Productos con caducidad', TRUE)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO tipos_movimiento (nombre, tipo) VALUES
  ('Compra', 'entrada'),
  ('Devolución cliente', 'entrada'),
  ('Ajuste entrada', 'entrada'),
  ('Venta', 'salida'),
  ('Consumo interno', 'salida'),
  ('Traslado', 'salida'),
  ('Ajuste salida', 'salida')
ON CONFLICT (nombre) DO NOTHING;

-- Si no hay ON CONFLICT, usar DELETE previo en entorno dev — aquí insert simple (ejecutar init en DB limpia)
-- Para re-ejecución segura, truncar en orden o usar script aparte. Seed asume DB post-init vacía de datos.

INSERT INTO ubicaciones (nombre, descripcion, zona, activo) VALUES
  ('Rack A1', 'Estantería principal pasillo A', 'Zona A', TRUE),
  ('Cámara fría B', 'Almacenamiento refrigerado', 'Zona B', TRUE),
  ('Bodega secundaria C', 'Repuestos y herramientas', 'Zona C', TRUE);

-- Ubicaciones extra (para demo)
INSERT INTO ubicaciones (nombre, descripcion, zona, activo)
SELECT 'Rack A2', 'Estantería pasillo A (nivel 2)', 'Zona A', TRUE
WHERE NOT EXISTS (SELECT 1 FROM ubicaciones WHERE nombre = 'Rack A2');
INSERT INTO ubicaciones (nombre, descripcion, zona, activo)
SELECT 'Rack D1', 'Estantería pasillo D (misceláneos)', 'Zona D', TRUE
WHERE NOT EXISTS (SELECT 1 FROM ubicaciones WHERE nombre = 'Rack D1');
INSERT INTO ubicaciones (nombre, descripcion, zona, activo)
SELECT 'Área de despacho', 'Zona de preparación y salida de pedidos', 'Zona Despacho', TRUE
WHERE NOT EXISTS (SELECT 1 FROM ubicaciones WHERE nombre = 'Área de despacho');

INSERT INTO proveedores (nombre, ruc_nit, telefono, email, direccion, activo) VALUES
  ('Distribuidora Andina S.A.', '20123456789', '+51 999 111 222', 'contacto@andina.test', 'Av. Industrial 123', TRUE),
  ('Importaciones del Norte', '20999888777', '+51 888 333 444', 'ventas@norte.test', 'Jr. Comercio 456', TRUE);

-- Proveedores extra (para demo)
INSERT INTO proveedores (nombre, ruc_nit, telefono, email, direccion, activo)
SELECT 'Suministros Pacífico', '20444555666', '+51 955 444 333', 'hola@pacifico.test', 'Av. Costanera 77', TRUE
WHERE NOT EXISTS (SELECT 1 FROM proveedores WHERE nombre = 'Suministros Pacífico');
INSERT INTO proveedores (nombre, ruc_nit, telefono, email, direccion, activo)
SELECT 'Agro Frío S.R.L.', '20666777888', '+51 944 111 000', 'ventas@agrofrio.test', 'Parque Industrial Km 12', TRUE
WHERE NOT EXISTS (SELECT 1 FROM proveedores WHERE nombre = 'Agro Frío S.R.L.');

INSERT INTO clientes (nombre, identificacion, email, telefono, direccion, puntos_fidelizacion, nivel_fidelidad, activo) VALUES
  ('Retail Express', 'CLI-1001', 'compras@retail.test', '+51 777 000 111', 'Calle Real 10', 120, 'Plata', TRUE),
  ('Mercado Local', 'CLI-1002', 'info@mercado.test', '+51 666 222 333', 'Plaza Central 5', 40, 'Bronce', TRUE);

-- Clientes extra (para demo)
INSERT INTO clientes (nombre, identificacion, email, telefono, direccion, puntos_fidelizacion, nivel_fidelidad, activo)
SELECT 'Ferretería Central', 'CLI-1003', 'ventas@ferrecentral.test', '+51 611 222 999', 'Av. Los Oficios 201', 260, 'Oro', TRUE
WHERE NOT EXISTS (SELECT 1 FROM clientes WHERE identificacion = 'CLI-1003');
INSERT INTO clientes (nombre, identificacion, email, telefono, direccion, puntos_fidelizacion, nivel_fidelidad, activo)
SELECT 'Cafetería Norte', 'CLI-1004', 'admin@cafeterianorte.test', '+51 699 100 200', 'Jr. Aroma 15', 15, 'Bronce', TRUE
WHERE NOT EXISTS (SELECT 1 FROM clientes WHERE identificacion = 'CLI-1004');

INSERT INTO reglas_fidelizacion (nombre, puntos_por_unidad, nivel_minimo, nivel_maximo, recompensa, activo) VALUES
  ('Regla estándar', 1, 'Bronce', 'Platino', 'Descuento y canjes', TRUE);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('date_format', 'DD/MM/YYYY', 'Formato de visualización de fechas'),
  ('currency', 'PEN', 'Código de moneda'),
  ('default_units', 'UND,KG,L,M3', 'Unidades de medida sugeridas'),
  ('default_stock_min', '5', 'Stock mínimo por defecto al crear productos'),
  ('system_name', 'WarehouseIQ', 'Nombre mostrado en la aplicación'),
  ('loyalty_points_per_sale_unit', '1', 'Puntos por unidad en ventas con cliente')
ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, descripcion = EXCLUDED.descripcion, updated_at = NOW();

-- Usuario admin — password: Admin123! (bcrypt 12 rounds)
INSERT INTO usuarios (nombre, email, password_hash, rol_id, activo)
SELECT
  'Administrador',
  'admin@warehouse.com',
  '$2b$12$DSKubbgpdhY05uAaq0cQq.cjOSi240Ag39xMXv9JiSRPY7Qhfsauq',
  r.id,
  TRUE
FROM roles r WHERE r.nombre = 'administrador'
ON CONFLICT (email) DO NOTHING;

INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
SELECT
  'SKU-001',
  'Cable HDMI 2m',
  'Cable certificado alta velocidad',
  c.id,
  15.00,
  28.50,
  'UND',
  45,
  10,
  u.id,
  TRUE
FROM categorias c, ubicaciones u
WHERE c.nombre = 'Electrónicos' AND u.nombre = 'Rack A1'
LIMIT 1
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
SELECT
  'SKU-002',
  'Martillo carpintero',
  'Martillo 16oz mango fibra',
  c.id,
  35.00,
  65.00,
  'UND',
  8,
  12,
  u.id,
  TRUE
FROM categorias c, ubicaciones u
WHERE c.nombre = 'Herramientas' AND u.nombre = 'Bodega secundaria C'
LIMIT 1
ON CONFLICT (codigo) DO NOTHING;

-- Productos extra (para demo)
INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
SELECT
  'SKU-003',
  'Guantes de nitrilo (caja x100)',
  'Guantes desechables para manipulación segura',
  c.id,
  18.00,
  32.00,
  'UND',
  120,
  30,
  u.id,
  TRUE
FROM categorias c, ubicaciones u
WHERE c.nombre = 'Insumos' AND u.nombre = 'Rack A2'
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
SELECT
  'SKU-004',
  'Taladro inalámbrico 18V',
  'Kit taladro con batería y cargador',
  c.id,
  220.00,
  349.00,
  'UND',
  6,
  5,
  u.id,
  TRUE
FROM categorias c, ubicaciones u
WHERE c.nombre = 'Herramientas' AND u.nombre = 'Rack D1'
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
SELECT
  'SKU-005',
  'Leche UHT 1L',
  'Leche UHT larga duración (para demo de vencimientos)',
  c.id,
  3.20,
  5.50,
  'UND',
  24,
  20,
  u.id,
  TRUE
FROM categorias c, ubicaciones u
WHERE c.nombre = 'Perecederos' AND u.nombre = 'Cámara fría B'
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
SELECT
  'SKU-006',
  'Cinta de embalaje 48mm',
  'Cinta transparente para despacho',
  c.id,
  4.50,
  8.90,
  'UND',
  14,
  25,
  u.id,
  TRUE
FROM categorias c, ubicaciones u
WHERE c.nombre = 'Insumos' AND u.nombre = 'Área de despacho'
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-001', CURRENT_DATE - 10, NULL, p.stock_actual, TRUE
FROM productos p WHERE p.codigo = 'SKU-001'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-002', CURRENT_DATE - 5, CURRENT_DATE + 20, p.stock_actual, TRUE
FROM productos p WHERE p.codigo = 'SKU-002'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

-- Lotes extra (para demo; algunos con vencimiento)
INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-003A', CURRENT_DATE - 30, NULL, 70, TRUE
FROM productos p WHERE p.codigo = 'SKU-003'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-003B', CURRENT_DATE - 8, NULL, 50, TRUE
FROM productos p WHERE p.codigo = 'SKU-003'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-005A', CURRENT_DATE - 12, CURRENT_DATE + 10, 12, TRUE
FROM productos p WHERE p.codigo = 'SKU-005'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-005B', CURRENT_DATE - 3, CURRENT_DATE + 60, 12, TRUE
FROM productos p WHERE p.codigo = 'SKU-005'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
SELECT p.id, 'LOTE-2025-006A', CURRENT_DATE - 20, NULL, 14, TRUE
FROM productos p WHERE p.codigo = 'SKU-006'
ON CONFLICT (producto_id, numero_lote) DO NOTHING;

-- Movimientos demo (historial básico para reportes)
INSERT INTO movimientos (
  producto_id, lote_id, tipo_movimiento_id, cantidad,
  stock_anterior, stock_nuevo,
  proveedor_id, cliente_id, usuario_id,
  observaciones, fecha
)
SELECT
  p.id,
  l.id,
  tm.id,
  15,
  60,
  45,
  NULL,
  c.id,
  u.id,
  'Venta demo (reduce stock a 45)',
  CURRENT_DATE - 2
FROM productos p
JOIN lotes l ON l.producto_id = p.id AND l.numero_lote = 'LOTE-2025-001'
JOIN tipos_movimiento tm ON tm.nombre = 'Venta'
JOIN clientes c ON c.identificacion = 'CLI-1001'
JOIN usuarios u ON u.email = 'admin@warehouse.com'
WHERE p.codigo = 'SKU-001';

INSERT INTO movimientos (
  producto_id, lote_id, tipo_movimiento_id, cantidad,
  stock_anterior, stock_nuevo,
  proveedor_id, cliente_id, usuario_id,
  observaciones, fecha
)
SELECT
  p.id,
  l.id,
  tm.id,
  4,
  12,
  8,
  NULL,
  c.id,
  u.id,
  'Venta demo (deja stock bajo mínimo)',
  CURRENT_DATE - 1
FROM productos p
JOIN lotes l ON l.producto_id = p.id AND l.numero_lote = 'LOTE-2025-002'
JOIN tipos_movimiento tm ON tm.nombre = 'Venta'
JOIN clientes c ON c.identificacion = 'CLI-1002'
JOIN usuarios u ON u.email = 'admin@warehouse.com'
WHERE p.codigo = 'SKU-002';

INSERT INTO movimientos (
  producto_id, lote_id, tipo_movimiento_id, cantidad,
  stock_anterior, stock_nuevo,
  proveedor_id, cliente_id, usuario_id,
  observaciones, fecha
)
SELECT
  p.id,
  l.id,
  tm.id,
  10,
  24,
  14,
  NULL,
  c.id,
  u.id,
  'Salida demo para módulo de despacho',
  CURRENT_DATE - 3
FROM productos p
JOIN lotes l ON l.producto_id = p.id AND l.numero_lote = 'LOTE-2025-006A'
JOIN tipos_movimiento tm ON tm.nombre = 'Consumo interno'
JOIN clientes c ON c.identificacion = 'CLI-1003'
JOIN usuarios u ON u.email = 'admin@warehouse.com'
WHERE p.codigo = 'SKU-006';

-- Alertas demo (stock bajo)
INSERT INTO alertas (producto_id, tipo, mensaje, atendida)
SELECT p.id, 'stock_bajo', 'Stock bajo: Martillo carpintero (SKU-002)', FALSE
FROM productos p
WHERE p.codigo = 'SKU-002';

INSERT INTO alertas (producto_id, tipo, mensaje, atendida)
SELECT p.id, 'stock_bajo', 'Stock bajo: Cinta de embalaje 48mm (SKU-006)', FALSE
FROM productos p
WHERE p.codigo = 'SKU-006';

COMMIT;
