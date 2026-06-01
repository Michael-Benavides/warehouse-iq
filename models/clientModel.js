const pool = require('../config/database');

async function list({ page = 1, limit = 20, q, nivel }) {
  const offset = (page - 1) * limit;
  const where = ['1=1'];
  const params = [];
  let i = 1;
  if (q) {
    where.push(`(nombre ILIKE $${i} OR identificacion ILIKE $${i} OR email ILIKE $${i})`);
    params.push(`%${q}%`);
    i++;
  }
  if (nivel) {
    where.push(`nivel_fidelidad = $${i++}`);
    params.push(nivel);
  }
  const w = where.join(' AND ');
  params.push(limit, offset);
  const base = `FROM clientes WHERE ${w}`;
  const rows = await pool.query(
    `SELECT * ${base} ORDER BY nombre LIMIT $${i++} OFFSET $${i++}`,
    params
  );
  const c = await pool.query(`SELECT COUNT(*)::int AS c ${base}`, params.slice(0, params.length - 2));
  return { rows: rows.rows, total: c.rows[0].c };
}

async function findById(id) {
  const r = await pool.query(`SELECT * FROM clientes WHERE id = $1`, [id]);
  return r.rows[0];
}

async function create(data) {
  const r = await pool.query(
    `INSERT INTO clientes (nombre, identificacion, email, telefono, direccion, puntos_fidelizacion, nivel_fidelidad, activo)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [
      data.nombre,
      data.identificacion || null,
      data.email || null,
      data.telefono || null,
      data.direccion || null,
      data.puntos_fidelizacion || 0,
      data.nivel_fidelidad || 'Bronce',
      data.activo !== false,
    ]
  );
  return r.rows[0];
}

async function update(id, data) {
  const r = await pool.query(
    `UPDATE clientes SET nombre=$2, identificacion=$3, email=$4, telefono=$5, direccion=$6,
      nivel_fidelidad=$7, activo=$8, updated_at=NOW()
     WHERE id=$1 RETURNING *`,
    [
      id,
      data.nombre,
      data.identificacion || null,
      data.email || null,
      data.telefono || null,
      data.direccion || null,
      data.nivel_fidelidad,
      data.activo,
    ]
  );
  return r.rows[0];
}

async function adjustPoints(id, delta) {
  await pool.query(
    `UPDATE clientes SET puntos_fidelizacion = GREATEST(0, puntos_fidelizacion + $2), updated_at = NOW() WHERE id = $1`,
    [id, delta]
  );
}

async function setPoints(id, points) {
  await pool.query(`UPDATE clientes SET puntos_fidelizacion = $2, updated_at = NOW() WHERE id = $1`, [id, points]);
}

module.exports = { list, findById, create, update, adjustPoints, setPoints };
