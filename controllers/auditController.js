const auditModel = require('../models/auditModel');

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 30);
  const { rows, total } = await auditModel.list({
    page,
    limit,
    usuario_id: req.query.usuario_id,
    entidad: req.query.entidad,
    desde: req.query.desde,
    hasta: req.query.hasta,
  });
  res.render('audit/index', { title: 'Auditoría', rows, total, page, limit, filters: req.query });
}

module.exports = { index };
