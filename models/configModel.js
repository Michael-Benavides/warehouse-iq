const pool = require('../config/database');

async function getAll() {
  const r = await pool.query(`SELECT * FROM configuracion ORDER BY clave`);
  return r.rows;
}

async function get(clave) {
  const r = await pool.query(`SELECT * FROM configuracion WHERE clave = $1`, [clave]);
  return r.rows[0];
}

async function set(clave, valor, descripcion) {
  await pool.query(
    `INSERT INTO configuracion (clave, valor, descripcion)
     VALUES ($1,$2,$3)
     ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, descripcion = EXCLUDED.descripcion, updated_at = NOW()`,
    [clave, valor, descripcion || null]
  );
}

async function map() {
  const rows = await getAll();
  const m = {};
  rows.forEach((r) => {
    m[r.clave] = r.valor;
  });
  return m;
}

module.exports = { getAll, get, set, map };
