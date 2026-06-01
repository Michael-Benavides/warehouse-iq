const pool = require('../config/database');

async function listByProduct(productoId) {
  const r = await pool.query(
    `SELECT l.*,
      CASE
        WHEN l.fecha_vencimiento IS NULL THEN 'vigente'
        WHEN l.fecha_vencimiento < CURRENT_DATE THEN 'vencido'
        WHEN l.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days' THEN 'proximo'
        ELSE 'vigente'
      END AS estado_vencimiento
     FROM lotes l
     WHERE l.producto_id = $1 AND l.activo = TRUE
     ORDER BY l.fecha_ingreso ASC, l.id ASC`,
    [productoId]
  );
  return r.rows;
}

async function findByProductAndLote(productoId, numero_lote) {
  const r = await pool.query(
    `SELECT * FROM lotes WHERE producto_id = $1 AND numero_lote = $2`,
    [productoId, numero_lote]
  );
  return r.rows[0];
}

async function create(client, row) {
  const r = await client.query(
    `INSERT INTO lotes (producto_id, numero_lote, fecha_ingreso, fecha_vencimiento, cantidad, activo)
     VALUES ($1,$2,$3,$4,$5,TRUE) RETURNING *`,
    [row.producto_id, row.numero_lote, row.fecha_ingreso, row.fecha_vencimiento || null, row.cantidad]
  );
  return r.rows[0];
}

async function incrementQuantity(client, loteId, delta) {
  const r = await client.query(
    `UPDATE lotes SET cantidad = cantidad + $2 WHERE id = $1 AND activo = TRUE RETURNING *`,
    [loteId, delta]
  );
  return r.rows[0];
}

async function fifoLotsForProduct(client, productoId) {
  const r = await client.query(
    `SELECT * FROM lotes WHERE producto_id = $1 AND activo = TRUE AND cantidad > 0
     ORDER BY fecha_ingreso ASC, id ASC FOR UPDATE`,
    [productoId]
  );
  return r.rows;
}

async function setQuantity(client, loteId, qty) {
  const r = await client.query(`UPDATE lotes SET cantidad = $2 WHERE id = $1 RETURNING *`, [loteId, qty]);
  return r.rows[0];
}

module.exports = {
  listByProduct,
  findByProductAndLote,
  create,
  incrementQuantity,
  fifoLotsForProduct,
  setQuantity,
};
