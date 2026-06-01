const loyaltyModel = require('../models/loyaltyModel');
const clientModel = require('../models/clientModel');
const configModel = require('../models/configModel');
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const { syncClienteNivel } = require('../utils/loyalty');
const { recordAudit } = require('../utils/audit');

async function index(req, res) {
  const [stats, topClientes, canjesRecientes, rules, cfg] = await Promise.all([
    loyaltyModel.dashboardStats(),
    loyaltyModel.topClientes(8),
    loyaltyModel.recentCanjes(8),
    loyaltyModel.rules(),
    configModel.get('loyalty_points_per_sale_unit'),
  ]);
  const puntosPorUnidad = Number(cfg?.valor || 1);
  const { rows: clientesCanje } = await clientModel.list({
    page: 1,
    limit: 100,
    activo: 'true',
  });
  res.render('loyalty/index', {
    title: 'Beneficios de clientes',
    stats,
    topClientes,
    canjesRecientes,
    rules,
    puntosPorUnidad,
    clientes: clientesCanje,
    errors: {},
    form: {},
    ok: req.query.ok === '1',
  });
}

async function redeemPost(req, res) {
  const errors = validationResult(req);
  const stats = await loyaltyModel.dashboardStats();
  const topClientes = await loyaltyModel.topClientes(8);
  const canjesRecientes = await loyaltyModel.recentCanjes(8);
  const rules = await loyaltyModel.rules();
  const cfg = await configModel.get('loyalty_points_per_sale_unit');
  const puntosPorUnidad = Number(cfg?.valor || 1);
  const { rows: clientesCanje } = await clientModel.list({ page: 1, limit: 100, activo: 'true' });

  const renderErr = (extra) =>
    res.status(422).render('loyalty/index', {
      title: 'Beneficios de clientes',
      stats,
      topClientes,
      canjesRecientes,
      rules,
      puntosPorUnidad,
      clientes: clientesCanje,
      errors: extra,
      form: req.body,
    });

  if (!errors.isEmpty()) return renderErr(errors.mapped());

  const clienteId = Number(req.body.cliente_id);
  const puntos = Number(req.body.puntos_canjeados);
  const c = await clientModel.findById(clienteId);
  if (!c || puntos <= 0 || c.puntos_fidelizacion < puntos) {
    return renderErr({ general: { msg: 'Puntos insuficientes o cliente inválido' } });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE clientes SET puntos_fidelizacion = puntos_fidelizacion - $2, updated_at = NOW() WHERE id = $1`,
      [clienteId, puntos]
    );
    await client.query(
      `INSERT INTO canjes_fidelizacion (cliente_id, puntos_canjeados, recompensa, usuario_id) VALUES ($1,$2,$3,$4)`,
      [clienteId, puntos, req.body.recompensa, req.user.id]
    );
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }

  await syncClienteNivel(clienteId);
  await recordAudit(req, {
    accion: 'Canje de puntos',
    entidad: 'canjes',
    entidad_id: clienteId,
    resumen: `${c.nombre}: −${puntos} pts — ${req.body.recompensa}`,
    datos_nuevos: { cliente: c.nombre, puntos, recompensa: req.body.recompensa },
  });

  res.redirect('/loyalty?ok=1');
}

async function report(req, res) {
  const { rows } = await clientModel.list({
    page: Number(req.query.page || 1),
    limit: 50,
    q: req.query.q,
    nivel: req.query.nivel,
  });
  res.render('loyalty/report', {
    title: 'Clientes y puntos',
    rows,
    filters: req.query,
    mailStatus: req.query.mail || null,
    mailDetail: req.query.mailDetail || null,
  });
}

module.exports = { index, redeemPost, report };
