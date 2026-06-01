const pool = require('../config/database');
const configModel = require('../models/configModel');

async function buildInventoryContextForRole(user) {
  const cfg = await configModel.map();
  const isAdmin = user?.rol === 'administrador';

  const summary = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE activo) AS productos_activos,
      COUNT(*) FILTER (WHERE activo AND stock_actual <= stock_minimo) AS productos_stock_bajo,
      COALESCE(SUM(stock_actual),0)::bigint AS unidades_totales
    FROM productos
  `);

  const alertSummary = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE atendida = FALSE) AS alertas_pendientes,
      COUNT(*) AS alertas_totales
    FROM alertas
  `);

  const recentAlerts = await pool.query(
    `SELECT a.id, a.tipo, a.mensaje, a.atendida, a.created_at, p.codigo, p.nombre AS producto
     FROM alertas a
     JOIN productos p ON p.id = a.producto_id
     WHERE a.atendida = FALSE
     ORDER BY a.created_at DESC
     LIMIT 10`
  );

  const lowStock = await pool.query(
    `SELECT p.codigo, p.nombre, p.stock_actual, p.stock_minimo, c.nombre AS categoria
     FROM productos p JOIN categorias c ON c.id = p.categoria_id
     WHERE p.activo = TRUE AND p.stock_actual <= p.stock_minimo
     ORDER BY (p.stock_actual - p.stock_minimo) ASC
     LIMIT 25`
  );

  const recentMovements = await pool.query(
    `SELECT m.fecha, p.codigo, p.nombre AS producto, tm.nombre AS tipo, tm.tipo AS flujo, m.cantidad
     FROM movimientos m
     JOIN productos p ON p.id = m.producto_id
     JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
     ORDER BY m.created_at DESC
     LIMIT 15`
  );

  let proveedores = [];
  let clientes = [];
  if (isAdmin) {
    const pr = await pool.query(`SELECT nombre, ruc_nit, activo FROM proveedores ORDER BY nombre LIMIT 20`);
    proveedores = pr.rows;
    const cl = await pool.query(
      `SELECT nombre, identificacion, nivel_fidelidad, puntos_fidelizacion, activo FROM clientes ORDER BY nombre LIMIT 20`
    );
    clientes = cl.rows;
  } else {
    const pr = await pool.query(
      `SELECT nombre, ruc_nit, activo FROM proveedores WHERE activo = TRUE ORDER BY nombre LIMIT 10`
    );
    proveedores = pr.rows;
    const cl = await pool.query(
      `SELECT nombre, identificacion, nivel_fidelidad, puntos_fidelizacion, activo FROM clientes WHERE activo = TRUE ORDER BY nombre LIMIT 10`
    );
    clientes = cl.rows;
  }

  return {
    configuracion: cfg,
    resumen: summary.rows[0],
    alertas_resumen: alertSummary.rows[0],
    alertas_pendientes: recentAlerts.rows,
    stock_bajo: lowStock.rows,
    movimientos_recientes: recentMovements.rows,
    proveedores,
    clientes,
    rol: user?.rol,
    usuario: user ? { nombre: user.nombre, email: user.email } : null,
  };
}

function contextToPromptText(ctx) {
  return JSON.stringify(ctx, null, 2);
}

module.exports = { buildInventoryContextForRole, contextToPromptText };
