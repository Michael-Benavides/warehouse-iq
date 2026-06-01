const pool = require('../config/database');

async function list({ page = 1, limit = 50, producto_id, tipo_movimiento_id, desde, hasta }) {
  const offset = (page - 1) * limit;
  const where = ['1=1'];
  const params = [];
  let i = 1;
  if (producto_id) {
    where.push(`m.producto_id = $${i++}`);
    params.push(producto_id);
  }
  if (tipo_movimiento_id) {
    where.push(`m.tipo_movimiento_id = $${i++}`);
    params.push(tipo_movimiento_id);
  }
  if (desde) {
    where.push(`m.fecha >= $${i++}`);
    params.push(desde);
  }
  if (hasta) {
    where.push(`m.fecha <= $${i++}`);
    params.push(hasta);
  }
  const w = where.join(' AND ');
  params.push(limit, offset);
  const sql = `
    SELECT m.*, p.nombre AS producto_nombre, p.codigo AS producto_codigo,
           tm.nombre AS tipo_nombre, tm.tipo AS tipo_flujo,
           pr.nombre AS proveedor_nombre, cl.nombre AS cliente_nombre,
           u.nombre AS usuario_nombre, l.numero_lote
    FROM movimientos m
    JOIN productos p ON p.id = m.producto_id
    JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
    LEFT JOIN proveedores pr ON pr.id = m.proveedor_id
    LEFT JOIN clientes cl ON cl.id = m.cliente_id
    JOIN usuarios u ON u.id = m.usuario_id
    LEFT JOIN lotes l ON l.id = m.lote_id
    WHERE ${w}
    ORDER BY m.created_at DESC
    LIMIT $${i++} OFFSET $${i++}
  `;
  const countSql = `SELECT COUNT(*)::int AS c FROM movimientos m WHERE ${w}`;
  const countParams = params.slice(0, params.length - 2);
  const [rows, count] = await Promise.all([pool.query(sql, params), pool.query(countSql, countParams)]);
  return { rows: rows.rows, total: count.rows[0].c };
}

async function timelineByProduct(productoId) {
  const r = await pool.query(
    `SELECT m.*, tm.nombre AS tipo_nombre, tm.tipo AS tipo_flujo, l.numero_lote
     FROM movimientos m
     JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
     LEFT JOIN lotes l ON l.id = m.lote_id
     WHERE m.producto_id = $1
     ORDER BY m.fecha ASC, m.created_at ASC`,
    [productoId]
  );
  return r.rows;
}

async function createMovement(client, row) {
  const r = await client.query(
    `INSERT INTO movimientos (producto_id, lote_id, tipo_movimiento_id, cantidad, stock_anterior, stock_nuevo, proveedor_id, cliente_id, usuario_id, observaciones, fecha)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [
      row.producto_id,
      row.lote_id || null,
      row.tipo_movimiento_id,
      row.cantidad,
      row.stock_anterior,
      row.stock_nuevo,
      row.proveedor_id || null,
      row.cliente_id || null,
      row.usuario_id,
      row.observaciones || null,
      row.fecha || new Date(),
    ]
  );
  return r.rows[0];
}

async function movementsLast7Days() {
  const r = await pool.query(
    `SELECT m.fecha::date AS dia, tm.tipo, SUM(m.cantidad)::bigint AS total
     FROM movimientos m
     JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
     WHERE m.fecha >= CURRENT_DATE - INTERVAL '6 days'
     GROUP BY m.fecha::date, tm.tipo
     ORDER BY dia`
  );
  return r.rows;
}

async function tipos() {
  const r = await pool.query(`SELECT * FROM tipos_movimiento ORDER BY tipo, nombre`);
  return r.rows;
}

async function findTipoById(id) {
  const r = await pool.query(`SELECT * FROM tipos_movimiento WHERE id = $1`, [id]);
  return r.rows[0];
}

async function entradasByProveedor(proveedorId) {
  const r = await pool.query(
    `SELECT m.*, p.nombre AS producto_nombre, p.codigo AS producto_codigo, tm.nombre AS tipo_nombre
     FROM movimientos m
     JOIN productos p ON p.id = m.producto_id
     JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
     WHERE m.proveedor_id = $1 AND tm.tipo = 'entrada'
     ORDER BY m.created_at DESC`,
    [proveedorId]
  );
  return r.rows;
}

async function salidasByCliente(clienteId) {
  const r = await pool.query(
    `SELECT m.*, p.nombre AS producto_nombre, p.codigo AS producto_codigo, tm.nombre AS tipo_nombre
     FROM movimientos m
     JOIN productos p ON p.id = m.producto_id
     JOIN tipos_movimiento tm ON tm.id = m.tipo_movimiento_id
     WHERE m.cliente_id = $1 AND tm.tipo = 'salida'
     ORDER BY m.created_at DESC`,
    [clienteId]
  );
  return r.rows;
}

module.exports = {
  list,
  timelineByProduct,
  createMovement,
  movementsLast7Days,
  tipos,
  findTipoById,
  entradasByProveedor,
  salidasByCliente,
};
