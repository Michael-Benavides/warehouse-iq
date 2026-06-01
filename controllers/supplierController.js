const { validationResult } = require('express-validator');
const supplierModel = require('../models/supplierModel');
const movementModel = require('../models/movementModel');

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const { rows, total } = await supplierModel.list({ page, limit, q: req.query.q });
  res.render('suppliers/index', { title: 'Proveedores', rows, total, page, limit, filters: req.query });
}

async function createPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const { rows, total } = await supplierModel.list({ page: 1, limit: 20 });
    return res.status(422).render('suppliers/index', {
      title: 'Proveedores',
      rows,
      total,
      page: 1,
      limit: 20,
      filters: {},
      formErrors: errors.mapped(),
      form: req.body,
    });
  }
  await supplierModel.create(req.body);
  res.redirect('/suppliers');
}

async function updatePost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.redirect('/suppliers');
  }
  await supplierModel.update(req.params.id, {
    nombre: req.body.nombre,
    ruc_nit: req.body.ruc_nit,
    telefono: req.body.telefono,
    email: req.body.email,
    direccion: req.body.direccion,
    activo: req.body.activo === 'on' || req.body.activo === 'true',
  });
  res.redirect('/suppliers');
}

async function searchApi(req, res) {
  const rows = await supplierModel.search(req.query.q || '', 25);
  res.json(rows);
}

async function detail(req, res) {
  const s = await supplierModel.findById(req.params.id);
  if (!s) return res.status(404).send('No encontrado');
  const historial = await movementModel.entradasByProveedor(s.id);
  res.render('suppliers/detail', { title: s.nombre, s, historial });
}

module.exports = { index, createPost, updatePost, searchApi, detail };
