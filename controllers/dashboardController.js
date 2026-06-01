const pool = require('../config/database');
const productModel = require('../models/productModel');
const movementModel = require('../models/movementModel');
const alertModel = require('../models/alertModel');

async function index(req, res) {
  const m = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM productos WHERE activo) AS productos,
      (SELECT COUNT(*)::int FROM productos WHERE activo AND stock_actual <= stock_minimo) AS stock_bajo,
      (SELECT COALESCE(SUM(stock_actual * precio_compra), 0)::numeric FROM productos WHERE activo) AS valor_inventario,
      (SELECT COUNT(*)::int FROM clientes WHERE activo) AS clientes,
      (SELECT COUNT(*)::int FROM proveedores WHERE activo) AS proveedores,
      (SELECT COUNT(*)::int FROM ubicaciones WHERE activo) AS ubicaciones,
      (SELECT COUNT(*)::int FROM productos WHERE activo = FALSE) AS productos_inactivos
  `);
  const movHoy = await pool.query(
    `SELECT COUNT(*)::int AS c FROM movimientos WHERE fecha = CURRENT_DATE`
  );
  const alertas = await alertModel.countPendientes();
  const metrics = {
    ...m.rows[0],
    movimientos_hoy: movHoy.rows[0].c,
    alertas,
  };
  res.render('dashboard/index', { title: 'Dashboard', metrics });
}

async function chartsData(req, res) {
  const stockCat = await productModel.stockByCategory();
  const mov7raw = await movementModel.movementsLast7Days();
  const labels = [];
  const map = new Map();
  for (let d = 6; d >= 0; d--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - d);
    const key = dt.toISOString().slice(0, 10);
    labels.push(key);
    map.set(key, { entrada: 0, salida: 0 });
  }
  mov7raw.forEach((row) => {
    const key = row.dia instanceof Date ? row.dia.toISOString().slice(0, 10) : String(row.dia).slice(0, 10);
    if (!map.has(key)) return;
    const cell = map.get(key);
    if (row.tipo === 'entrada') cell.entrada += Number(row.total);
    if (row.tipo === 'salida') cell.salida += Number(row.total);
  });
  const entradaSerie = labels.map((k) => map.get(k).entrada);
  const salidaSerie = labels.map((k) => map.get(k).salida);
  const top = await productModel.topMoved(5);
  res.json({ stockCat, labels, entradaSerie, salidaSerie, top });
}

async function notificationsCount(req, res) {
  const c = await alertModel.countPendientes();
  res.json({ count: c });
}

async function notificationsList(req, res) {
  const rows = await alertModel.listPendientes(30);
  res.json({ rows });
}

async function notificationMark(req, res) {
  await alertModel.marcarAtendida(req.params.id);
  if (req.xhr || req.get('X-Requested-With') === 'XMLHttpRequest' || req.headers.accept?.includes('application/json')) {
    return res.json({ ok: true });
  }
  res.redirect(req.get('Referer') || '/dashboard');
}

module.exports = { index, chartsData, notificationsCount, notificationsList, notificationMark };
