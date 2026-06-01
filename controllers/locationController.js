const { validationResult } = require('express-validator');
const locationModel = require('../models/locationModel');

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 30);
  const { rows, total } = await locationModel.list({ page, limit, q: req.query.q });
  res.render('locations/index', { title: 'Ubicaciones', rows, total, page, limit, filters: req.query, formErrors: null, form: {} });
}

async function createPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const { rows, total } = await locationModel.list({ page: 1, limit: 30 });
    return res.status(422).render('locations/index', {
      title: 'Ubicaciones',
      rows,
      total,
      page: 1,
      limit: 30,
      filters: {},
      formErrors: errors.mapped(),
      form: req.body,
    });
  }
  await locationModel.create(req.body);
  res.redirect('/locations');
}

async function editGet(req, res) {
  const u = await locationModel.findById(req.params.id);
  if (!u) return res.redirect('/locations');
  res.render('locations/edit', { title: 'Editar ubicación', u });
}

async function updatePost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.redirect('/locations');
  await locationModel.update(req.params.id, {
    nombre: req.body.nombre,
    descripcion: req.body.descripcion,
    zona: req.body.zona,
    activo: req.body.activo === 'on' || req.body.activo === 'true',
  });
  res.redirect('/locations');
}

module.exports = { index, createPost, editGet, updatePost };
