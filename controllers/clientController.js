const { validationResult } = require('express-validator');
const clientModel = require('../models/clientModel');
const movementModel = require('../models/movementModel');
const loyaltyModel = require('../models/loyaltyModel');

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const { rows, total } = await clientModel.list({
    page,
    limit,
    q: req.query.q,
    nivel: req.query.nivel,
  });
  res.render('clients/index', { title: 'Clientes', rows, total, page, limit, filters: req.query, formErrors: null, form: {} });
}

async function createPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const { rows, total } = await clientModel.list({ page: 1, limit: 20 });
    return res.status(422).render('clients/index', {
      title: 'Clientes',
      rows,
      total,
      page: 1,
      limit: 20,
      filters: {},
      formErrors: errors.mapped(),
      form: req.body,
    });
  }
  await clientModel.create(req.body);
  res.redirect('/clients');
}

async function updatePost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.redirect('/clients');
  await clientModel.update(req.params.id, {
    nombre: req.body.nombre,
    identificacion: req.body.identificacion,
    email: req.body.email,
    telefono: req.body.telefono,
    direccion: req.body.direccion,
    nivel_fidelidad: req.body.nivel_fidelidad,
    activo: req.body.activo === 'on' || req.body.activo === 'true',
  });
  res.redirect('/clients');
}

async function detail(req, res) {
  const c = await clientModel.findById(req.params.id);
  if (!c) return res.status(404).send('No encontrado');
  const [historial, canjes, ventasResumen] = await Promise.all([
    movementModel.salidasByCliente(c.id),
    loyaltyModel.canjesByCliente(c.id),
    loyaltyModel.ventasResumenCliente(c.id),
  ]);
  res.render('clients/detail', {
    title: c.nombre,
    c,
    historial,
    canjes,
    ventasResumen,
  });
}

module.exports = { index, createPost, updatePost, detail };
