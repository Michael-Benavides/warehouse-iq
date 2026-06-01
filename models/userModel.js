const pool = require('../config/database');

async function findByEmail(email) {
  const r = await pool.query(
    `SELECT u.*, r.nombre AS rol_nombre FROM usuarios u
     JOIN roles r ON r.id = u.rol_id
     WHERE u.email = $1`,
    [email]
  );
  return r.rows[0];
}

async function findById(id) {
  const r = await pool.query(
    `SELECT u.id, u.nombre, u.email, u.activo, u.avatar, u.rol_id, r.nombre AS rol_nombre, u.created_at
     FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.id = $1`,
    [id]
  );
  return r.rows[0];
}

async function findByIdWithPassword(id) {
  const r = await pool.query(`SELECT * FROM usuarios WHERE id = $1`, [id]);
  return r.rows[0];
}

async function updatePassword(id, password_hash) {
  await pool.query(`UPDATE usuarios SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
    password_hash,
    id,
  ]);
}

async function setResetToken(email, token, expiry) {
  const r = await pool.query(
    `UPDATE usuarios SET reset_token = $2, reset_token_expiry = $3, updated_at = NOW()
     WHERE email = $1 AND activo = TRUE RETURNING id`,
    [email, token, expiry]
  );
  return r.rowCount;
}

async function findByResetToken(token) {
  const r = await pool.query(
    `SELECT * FROM usuarios WHERE reset_token = $1 AND reset_token_expiry > NOW() AND activo = TRUE`,
    [token]
  );
  return r.rows[0];
}

async function clearResetToken(id) {
  await pool.query(`UPDATE usuarios SET reset_token = NULL, reset_token_expiry = NULL, updated_at = NOW() WHERE id = $1`, [
    id,
  ]);
}

async function list({ page = 1, limit = 20, q }) {
  const offset = (page - 1) * limit;
  const params = [];
  let where = 'WHERE 1=1';
  if (q) {
    params.push(`%${q}%`, `%${q}%`);
    where += ` AND (u.nombre ILIKE $1 OR u.email ILIKE $2)`;
  }
  params.push(limit, offset);
  const base = `FROM usuarios u JOIN roles r ON r.id = u.rol_id ${where}`;
  const rows = await pool.query(
    `SELECT u.id, u.nombre, u.email, u.activo, u.avatar, u.created_at, u.rol_id, r.nombre AS rol_nombre
     ${base} ORDER BY u.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const c = await pool.query(`SELECT COUNT(*)::int AS c ${base}`, params.slice(0, params.length - 2));
  return { rows: rows.rows, total: c.rows[0].c };
}

async function createUser({ nombre, email, password_hash, rol_id, activo = true }) {
  const r = await pool.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol_id, activo)
     VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [nombre, email, password_hash, rol_id, activo]
  );
  return r.rows[0].id;
}

async function updateUser(id, { nombre, email, rol_id, activo, avatar }) {
  const fields = [];
  const vals = [];
  let i = 1;
  if (nombre !== undefined) {
    fields.push(`nombre = $${i++}`);
    vals.push(nombre);
  }
  if (email !== undefined) {
    fields.push(`email = $${i++}`);
    vals.push(email);
  }
  if (rol_id !== undefined) {
    fields.push(`rol_id = $${i++}`);
    vals.push(rol_id);
  }
  if (activo !== undefined) {
    fields.push(`activo = $${i++}`);
    vals.push(activo);
  }
  if (avatar !== undefined) {
    fields.push(`avatar = $${i++}`);
    vals.push(avatar);
  }
  fields.push('updated_at = NOW()');
  vals.push(id);
  await pool.query(`UPDATE usuarios SET ${fields.join(', ')} WHERE id = $${i}`, vals);
}

async function rolesList() {
  const r = await pool.query(`SELECT * FROM roles ORDER BY id`);
  return r.rows;
}

module.exports = {
  findByEmail,
  findById,
  findByIdWithPassword,
  updatePassword,
  setResetToken,
  findByResetToken,
  clearResetToken,
  list,
  createUser,
  updateUser,
  rolesList,
};
