const loyaltyModel = require('../models/loyaltyModel');
const clientModel = require('../models/clientModel');
const { validationResult } = require('express-validator');
const pool = require('../config/database');

async function index(req, res) {
  const rules = await loyaltyModel.rules();
  const { rows: clientes } = await clientModel.list({ page: 1, limit: 50 });
  res.render('loyalty/index', { title: 'Fidelización', rules, clientes, errors: {}, form: {} });
}

async function redeemPost(req, res) {
  const errors = validationResult(req);
  const rules = await loyaltyModel.rules();
  const { rows: clientes } = await clientModel.list({ page: 1, limit: 50 });
  if (!errors.isEmpty()) {
    return res.status(422).render('loyalty/index', {
      title: 'Fidelización',
      rules,
      clientes,
      errors: errors.mapped(),
      form: req.body,
    });
  }
  const clienteId = Number(req.body.cliente_id);
  const puntos = Number(req.body.puntos_canjeados);
  const c = await clientModel.findById(clienteId);
  if (!c || puntos <= 0 || c.puntos_fidelizacion < puntos) {
    return res.status(422).render('loyalty/index', {
      title: 'Fidelización',
      rules,
      clientes,
      errors: { general: { msg: 'Puntos insuficientes' } },
      form: req.body,
    });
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
  await require('../utils/loyalty').syncClienteNivel(clienteId);
  res.redirect('/loyalty');
}

async function report(req, res) {
  const { rows } = await clientModel.list({
    page: Number(req.query.page || 1),
    limit: 50,
    q: req.query.q,
    nivel: req.query.nivel,
  });
  res.render('loyalty/report', {
    title: 'Reporte de clientes',
    rows,
    filters: req.query,
    mailStatus: req.query.mail || null,
    mailDetail: req.query.mailDetail || null,
  });
}

module.exports = { index, redeemPost, report };
