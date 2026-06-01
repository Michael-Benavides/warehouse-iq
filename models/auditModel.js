const pool = require('../config/database');

async function create({ usuario_id, accion, entidad, entidad_id, datos_anteriores, datos_nuevos, ip }) {
  const r = await pool.query(
    `INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, datos_anteriores, datos_nuevos, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [usuario_id, accion, entidad, entidad_id, datos_anteriores, datos_nuevos, ip]
  );
  return r.rows[0];
}

async function list({ page = 1, limit = 20, usuario_id, entidad, desde, hasta }) {
  const offset = (page - 1) * limit;
  const where = [];
  const params = [];
  let i = 1;
  if (usuario_id) {
    where.push(`a.usuario_id = $${i++}`);
    params.push(usuario_id);
  }
  if (entidad) {
    where.push(`a.entidad ILIKE $${i++}`);
    params.push(`%${entidad}%`);
  }
  if (desde) {
    where.push(`a.created_at >= $${i++}`);
    params.push(desde);
  }
  if (hasta) {
    where.push(`a.created_at <= $${i++}`);
    params.push(hasta);
  }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  params.push(limit, offset);
  const q = `
    SELECT a.*, u.nombre AS usuario_nombre, u.email AS usuario_email
    FROM auditoria a
    LEFT JOIN usuarios u ON u.id = a.usuario_id
    ${w}
    ORDER BY a.created_at DESC
    LIMIT $${i++} OFFSET $${i++}
  `;
  const countQ = `SELECT COUNT(*)::int AS c FROM auditoria a ${w}`;
  const countParams = params.slice(0, params.length - 2);
  const [rows, count] = await Promise.all([pool.query(q, params), pool.query(countQ, countParams)]);
  return { rows: rows.rows, total: count.rows[0].c };
}

module.exports = { create, list };
