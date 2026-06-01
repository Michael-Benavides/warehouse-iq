const pool = require('../config/database');

async function insert({ producto_id, tipo, mensaje }) {
  await pool.query(`INSERT INTO alertas (producto_id, tipo, mensaje) VALUES ($1,$2,$3)`, [
    producto_id,
    tipo,
    mensaje,
  ]);
}

async function countPendientes() {
  const r = await pool.query(`SELECT COUNT(*)::int AS c FROM alertas WHERE atendida = FALSE`);
  return r.rows[0].c;
}

async function listPendientes(limit = 20) {
  const r = await pool.query(
    `SELECT a.*, p.nombre AS producto_nombre, p.codigo AS producto_codigo, p.stock_actual, p.stock_minimo
     FROM alertas a
     JOIN productos p ON p.id = a.producto_id
     WHERE a.atendida = FALSE
     ORDER BY a.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return r.rows;
}

async function marcarAtendida(id) {
  await pool.query(`UPDATE alertas SET atendida = TRUE WHERE id = $1`, [id]);
}

async function listPage({ page = 1, limit = 30, atendida }) {
  const offset = (page - 1) * limit;
  const where = ['1=1'];
  const params = [];
  let i = 1;
  if (atendida === 'true') where.push('a.atendida = TRUE');
  if (atendida === 'false') where.push('a.atendida = FALSE');
  const w = where.join(' AND ');
  params.push(limit, offset);
  const lim = `$${i++}`;
  const off = `$${i++}`;
  const rows = await pool.query(
    `SELECT a.*, p.nombre AS producto_nombre FROM alertas a
     JOIN productos p ON p.id = a.producto_id
     WHERE ${w}
     ORDER BY a.created_at DESC
     LIMIT ${lim} OFFSET ${off}`,
    params
  );
  const c = await pool.query(`SELECT COUNT(*)::int AS c FROM alertas a WHERE ${w}`);
  return { rows: rows.rows, total: c.rows[0].c };
}

module.exports = { insert, countPendientes, listPendientes, marcarAtendida, listPage };
