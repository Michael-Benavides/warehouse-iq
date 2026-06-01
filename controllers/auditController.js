const auditModel = require('../models/auditModel');
const { formatRow, CATEGORIAS } = require('../utils/audit');

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 25);
  const { rows, total } = await auditModel.list({
    page,
    limit,
    usuario_id: req.query.usuario_id,
    categoria: req.query.categoria,
    desde: req.query.desde,
    hasta: req.query.hasta,
    solo_relevantes: true,
  });
  const summary = await auditModel.summary();
  const formatted = rows.map(formatRow);
  res.render('audit/index', {
    title: 'Historial de operaciones',
    rows: formatted,
    total,
    page,
    limit,
    filters: req.query,
    summary,
    categorias: CATEGORIAS,
  });
}

module.exports = { index };
