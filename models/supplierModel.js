const pool = require('../config/database');

async function list({ page = 1, limit = 20, q }) {
  const offset = (page - 1) * limit;
  const params = [];
  let where = 'WHERE 1=1';
  if (q) {
    params.push(`%${q}%`, `%${q}%`);
    where += ` AND (nombre ILIKE $1 OR ruc_nit ILIKE $2 OR email ILIKE $2)`;
  }
  params.push(limit, offset);
  const base = `FROM proveedores ${where}`;
  const rows = await pool.query(
    `SELECT * ${base} ORDER BY nombre LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const c = await pool.query(`SELECT COUNT(*)::int AS c ${base}`, params.slice(0, params.length - 2));
  return { rows: rows.rows, total: c.rows[0].c };
}

async function search(q, limit = 25) {
  if (!q || !String(q).trim()) {
    const r = await pool.query(
      `SELECT id, nombre, ruc_nit, email FROM proveedores WHERE activo = TRUE ORDER BY nombre LIMIT $1`,
      [limit]
    );
    return r.rows;
  }
  const r = await pool.query(
    `SELECT id, nombre, ruc_nit, email FROM proveedores
     WHERE activo = TRUE AND (nombre ILIKE $1 OR ruc_nit ILIKE $1)
     ORDER BY nombre LIMIT $2`,
    [`%${q}%`, limit]
  );
  return r.rows;
}

async function findById(id) {
  const r = await pool.query(`SELECT * FROM proveedores WHERE id = $1`, [id]);
  return r.rows[0];
}

async function create(data) {
  const r = await pool.query(
    `INSERT INTO proveedores (nombre, ruc_nit, telefono, email, direccion, activo)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [data.nombre, data.ruc_nit || null, data.telefono || null, data.email || null, data.direccion || null, data.activo !== false]
  );
  return r.rows[0];
}

async function update(id, data) {
  const r = await pool.query(
    `UPDATE proveedores SET nombre=$2, ruc_nit=$3, telefono=$4, email=$5, direccion=$6, activo=$7, updated_at=NOW()
     WHERE id=$1 RETURNING *`,
    [id, data.nombre, data.ruc_nit || null, data.telefono || null, data.email || null, data.direccion || null, data.activo]
  );
  return r.rows[0];
}

module.exports = { list, search, findById, create, update };
