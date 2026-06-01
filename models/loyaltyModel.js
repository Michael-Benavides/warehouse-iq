const pool = require('../config/database');

async function rules() {
  const r = await pool.query(`SELECT * FROM reglas_fidelizacion WHERE activo = TRUE ORDER BY id`);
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

module.exports = { rules, createCanje, canjesByCliente };
