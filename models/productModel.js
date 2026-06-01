const pool = require('../config/database');

async function list({
  page = 1,
  limit = 20,
  q,
  categoria_id,
  activo,
  stock,
}) {
  const offset = (page - 1) * limit;
  const where = ['1=1'];
  const params = [];
  let i = 1;
  if (q) {
    where.push(`(p.nombre ILIKE $${i} OR p.codigo ILIKE $${i} OR c.nombre ILIKE $${i})`);
    params.push(`%${q}%`);
    i++;
  }
  if (categoria_id) {
    where.push(`p.categoria_id = $${i++}`);
    params.push(categoria_id);
  }
  if (activo === 'true' || activo === '1') where.push(`p.activo = TRUE`);
  if (activo === 'false' || activo === '0') where.push(`p.activo = FALSE`);
  if (stock === 'bajo') where.push(`p.stock_actual <= p.stock_minimo`);
  if (stock === 'ok') where.push(`p.stock_actual > p.stock_minimo`);
  const w = where.join(' AND ');
  params.push(limit, offset);
  const sql = `
    SELECT p.*, c.nombre AS categoria_nombre, u.nombre AS ubicacion_nombre
    FROM productos p
    JOIN categorias c ON c.id = p.categoria_id
    LEFT JOIN ubicaciones u ON u.id = p.ubicacion_id
    WHERE ${w}
    ORDER BY p.updated_at DESC
    LIMIT $${i++} OFFSET $${i++}
  `;
  const countSql = `
    SELECT COUNT(*)::int AS c
    FROM productos p
    JOIN categorias c ON c.id = p.categoria_id
    WHERE ${w}
  `;
  const countParams = params.slice(0, params.length - 2);
  const [rows, count] = await Promise.all([pool.query(sql, params), pool.query(countSql, countParams)]);
  return { rows: rows.rows, total: count.rows[0].c };
}

async function findById(id) {
  const r = await pool.query(
    `SELECT p.*, c.nombre AS categoria_nombre, u.nombre AS ubicacion_nombre
     FROM productos p
     JOIN categorias c ON c.id = p.categoria_id
     LEFT JOIN ubicaciones u ON u.id = p.ubicacion_id
     WHERE p.id = $1`,
    [id]
  );
  return r.rows[0];
}

async function findByCodigo(codigo, excludeId) {
  const params = [codigo];
  let sql = `SELECT id FROM productos WHERE codigo = $1`;
  if (excludeId) {
    sql += ` AND id <> $2`;
    params.push(excludeId);
  }
  const r = await pool.query(sql, params);
  return r.rows[0];
}

async function create(data) {
  const r = await pool.query(
    `INSERT INTO productos (codigo, nombre, descripcion, categoria_id, precio_compra, precio_venta, unidad_medida, stock_actual, stock_minimo, ubicacion_id, activo)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [
      data.codigo,
      data.nombre,
      data.descripcion || null,
      data.categoria_id,
      data.precio_compra,
      data.precio_venta,
      data.unidad_medida,
      data.stock_actual || 0,
      data.stock_minimo,
      data.ubicacion_id || null,
      data.activo !== false,
    ]
  );
  return r.rows[0];
}

async function update(id, data) {
  const r = await pool.query(
    `UPDATE productos SET
      codigo = $2,
      nombre = $3,
      descripcion = $4,
      categoria_id = $5,
      precio_compra = $6,
      precio_venta = $7,
      unidad_medida = $8,
      stock_minimo = $9,
      ubicacion_id = $10,
      activo = $11,
      updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [
      id,
      data.codigo,
      data.nombre,
      data.descripcion ?? null,
      data.categoria_id,
      data.precio_compra,
      data.precio_venta,
      data.unidad_medida,
      data.stock_minimo,
      data.ubicacion_id ?? null,
      data.activo,
    ]
  );
  return r.rows[0];
}

async function setStock(id, stock) {
  await pool.query(`UPDATE productos SET stock_actual = $2, updated_at = NOW() WHERE id = $1`, [id, stock]);
}

async function hasMovements(productoId) {
  const r = await pool.query(`SELECT 1 FROM movimientos WHERE producto_id = $1 LIMIT 1`, [productoId]);
  return r.rowCount > 0;
}

async function categoriasActivas() {
  const r = await pool.query(`SELECT * FROM categorias WHERE activo = TRUE ORDER BY nombre`);
  return r.rows;
}

async function stockByCategory() {
  const r = await pool.query(
    `SELECT c.nombre, COALESCE(SUM(p.stock_actual),0)::bigint AS total
     FROM categorias c
     LEFT JOIN productos p ON p.categoria_id = c.id AND p.activo = TRUE
     GROUP BY c.id, c.nombre ORDER BY total DESC`
  );
  return r.rows;
}

async function topMoved(limit = 5) {
  const r = await pool.query(
    `SELECT p.nombre, p.codigo, SUM(m.cantidad)::bigint AS movimientos
     FROM movimientos m
     JOIN productos p ON p.id = m.producto_id
     WHERE m.fecha >= CURRENT_DATE - INTERVAL '30 days'
     GROUP BY p.id, p.nombre, p.codigo
     ORDER BY movimientos DESC
     LIMIT $1`,
    [limit]
  );
  return r.rows;
}

module.exports = {
  list,
  findById,
  findByCodigo,
  create,
  update,
  setStock,
  hasMovements,
  categoriasActivas,
  stockByCategory,
  topMoved,
};
