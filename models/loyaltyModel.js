const pool = require('../config/database');

async function rules() {
  const r = await pool.query(`SELECT * FROM reglas_fidelizacion WHERE activo = TRUE ORDER BY id`);
  return r.rows;
}

async function dashboardStats() {
  const r = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE activo = TRUE)::int AS clientes_activos,
      COALESCE(SUM(puntos_fidelizacion) FILTER (WHERE activo = TRUE), 0)::int AS puntos_en_circulacion,
      COUNT(*) FILTER (WHERE activo = TRUE AND nivel_fidelidad = 'Bronce')::int AS nivel_bronce,
      COUNT(*) FILTER (WHERE activo = TRUE AND nivel_fidelidad = 'Plata')::int AS nivel_plata,
      COUNT(*) FILTER (WHERE activo = TRUE AND nivel_fidelidad = 'Oro')::int AS nivel_oro,
      COUNT(*) FILTER (WHERE activo = TRUE AND nivel_fidelidad = 'Platino')::int AS nivel_platino
    FROM clientes
  `);
  const canjesMes = await pool.query(`
    SELECT COUNT(*)::int AS canjes, COALESCE(SUM(puntos_canjeados), 0)::int AS puntos_canjeados
    FROM canjes_fidelizacion
    WHERE fecha >= date_trunc('month', CURRENT_DATE)
  `);
  const ventasMes = await pool.query(`
    SELECT COUNT(DISTINCT m.cliente_id)::int AS clientes_con_compra,
           COALESCE(SUM(m.cantidad), 0)::int AS unidades_vendidas
    FROM movimientos m
    JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
    WHERE tm.nombre = 'Venta' AND m.cliente_id IS NOT NULL
      AND m.fecha >= date_trunc('month', CURRENT_DATE)::date
  `);
  return {
    ...r.rows[0],
    canjes_mes: canjesMes.rows[0].canjes,
    puntos_canjeados_mes: canjesMes.rows[0].puntos_canjeados,
    clientes_con_compra_mes: ventasMes.rows[0].clientes_con_compra,
    unidades_vendidas_mes: ventasMes.rows[0].unidades_vendidas,
  };
}

async function topClientes(limit = 8) {
  const r = await pool.query(
    `SELECT id, nombre, identificacion, nivel_fidelidad, puntos_fidelizacion
     FROM clientes WHERE activo = TRUE
     ORDER BY puntos_fidelizacion DESC, nombre ASC
     LIMIT $1`,
    [limit]
  );
  return r.rows;
}

async function recentCanjes(limit = 10) {
  const r = await pool.query(
    `SELECT cj.*, cl.nombre AS cliente_nombre, u.nombre AS usuario_nombre
     FROM canjes_fidelizacion cj
     JOIN clientes cl ON cl.id = cj.cliente_id
     LEFT JOIN usuarios u ON u.id = cj.usuario_id
     ORDER BY cj.fecha DESC
     LIMIT $1`,
    [limit]
  );
  return r.rows;
}

async function createCanje({ cliente_id, puntos_canjeados, recompensa, usuario_id }) {
  const r = await pool.query(
    `INSERT INTO canjes_fidelizacion (cliente_id, puntos_canjeados, recompensa, usuario_id)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [cliente_id, puntos_canjeados, recompensa, usuario_id]
  );
  return r.rows[0];
}

async function canjesByCliente(clienteId) {
  const r = await pool.query(
    `SELECT c.*, u.nombre AS usuario_nombre
     FROM canjes_fidelizacion c
     LEFT JOIN usuarios u ON u.id = c.usuario_id
     WHERE c.cliente_id = $1 ORDER BY c.fecha DESC`,
    [clienteId]
  );
  return r.rows;
}

async function ventasResumenCliente(clienteId) {
  const r = await pool.query(
    `SELECT COUNT(*)::int AS ventas, COALESCE(SUM(m.cantidad), 0)::int AS unidades
     FROM movimientos m
     JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
     WHERE m.cliente_id = $1 AND tm.nombre = 'Venta'`,
    [clienteId]
  );
  return r.rows[0];
}

module.exports = {
  rules,
  dashboardStats,
  topClientes,
  recentCanjes,
  createCanje,
  canjesByCliente,
  ventasResumenCliente,
};
