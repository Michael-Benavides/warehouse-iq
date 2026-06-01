const pool = require('../config/database');

async function list({ page = 1, limit = 50, q }) {
  const offset = (page - 1) * limit;
  const params = [];
  let where = 'WHERE 1=1';
  if (q) {
    params.push(`%${q}%`);
    where += ` AND (nombre ILIKE $1 OR zona ILIKE $1)`;
  }
  params.push(limit, offset);
  const base = `FROM ubicaciones ${where}`;
  const rows = await pool.query(
    `SELECT *, (SELECT COUNT(*)::int FROM productos p WHERE p.ubicacion_id = ubicaciones.id) AS productos_count
     ${base} ORDER BY zona, nombre LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const c = await pool.query(`SELECT COUNT(*)::int AS c ${base}`, params.slice(0, params.length - 2));
  return { rows: rows.rows, total: c.rows[0].c };
}

async function allActive() {
  const r = await pool.query(`SELECT * FROM ubicaciones WHERE activo = TRUE ORDER BY nombre`);
  return r.rows;
}

async function findById(id) {
  const r = await pool.query(`SELECT * FROM ubicaciones WHERE id = $1`, [id]);
  return r.rows[0];
}

async function create(data) {
  const r = await pool.query(
    `INSERT INTO ubicaciones (nombre, descripcion, zona, activo) VALUES ($1,$2,$3,$4) RETURNING *`,
    [data.nombre, data.descripcion || null, data.zona || null, data.activo !== false]
  );
  return r.rows[0];
}

async function update(id, data) {
  const r = await pool.query(
    `UPDATE ubicaciones SET nombre=$2, descripcion=$3, zona=$4, activo=$5 WHERE id=$1 RETURNING *`,
    [id, data.nombre, data.descripcion || null, data.zona || null, data.activo]
  );
  return r.rows[0];
}

module.exports = { list, allActive, findById, create, update };
