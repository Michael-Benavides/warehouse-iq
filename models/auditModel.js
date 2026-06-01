const pool = require('../config/database');

async function create({ usuario_id, accion, entidad, entidad_id, datos_anteriores, datos_nuevos, ip }) {
  const r = await pool.query(
    `INSERT INTO auditoria (usuario_id, accion, entidad, entidad_id, datos_anteriores, datos_nuevos, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [usuario_id, accion, entidad, entidad_id, datos_anteriores, datos_nuevos, ip]
  );
  return r.rows[0];
}

async function list({ page = 1, limit = 20, usuario_id, entidad, categoria, desde, hasta, solo_relevantes = true }) {
  const offset = (page - 1) * limit;
  const where = [];
  const params = [];
  let i = 1;

  if (solo_relevantes) {
    where.push(`(a.entidad IS NULL OR a.entidad <> 'http')`);
  }
  if (usuario_id) {
    where.push(`a.usuario_id = $${i++}`);
    params.push(usuario_id);
  }
  if (entidad) {
    where.push(`a.entidad = $${i++}`);
    params.push(entidad);
  }
  if (categoria === 'movimientos') {
    where.push(`a.entidad = 'movimientos'`);
  } else if (categoria === 'inventario') {
    where.push(`a.entidad = 'productos'`);
  } else if (categoria === 'sistema') {
    where.push(`a.entidad = 'configuracion'`);
  } else if (categoria === 'usuarios') {
    where.push(`a.entidad = 'usuarios'`);
  } else if (categoria === 'beneficios') {
    where.push(`a.entidad IN ('canjes', 'clientes')`);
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
  const countParams = params.slice(0, params.length - 2);
  const countQ = `SELECT COUNT(*)::int AS c FROM auditoria a ${w}`;
  const [rows, count] = await Promise.all([pool.query(q, params), pool.query(countQ, countParams)]);

  const parsed = rows.rows.map((row) => {
    const r = { ...row };
    if (typeof r.datos_nuevos === 'string') {
      try {
        r.datos_nuevos = JSON.parse(r.datos_nuevos);
      } catch {
        r.datos_nuevos = null;
      }
    }
    if (typeof r.datos_anteriores === 'string') {
      try {
        r.datos_anteriores = JSON.parse(r.datos_anteriores);
      } catch {
        r.datos_anteriores = null;
      }
    }
    return r;
  });

  return { rows: parsed, total: count.rows[0].c };
}

async function summary() {
  const r = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE entidad = 'movimientos' AND created_at >= NOW() - INTERVAL '7 days')::int AS movimientos_7d,
      COUNT(*) FILTER (WHERE entidad = 'productos' AND created_at >= NOW() - INTERVAL '7 days')::int AS productos_7d,
      COUNT(*) FILTER (WHERE entidad = 'configuracion' AND created_at >= NOW() - INTERVAL '30 days')::int AS config_30d
    FROM auditoria
    WHERE entidad IS NULL OR entidad <> 'http'
  `);
  return r.rows[0];
}

module.exports = { create, list, summary };
