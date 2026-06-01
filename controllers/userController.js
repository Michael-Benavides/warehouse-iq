const { validationResult } = require('express-validator');
const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const { rows, total } = await userModel.list({ page, limit, q: req.query.q });
  const roles = await userModel.rolesList();
  res.render('users/index', { title: 'Usuarios', rows, total, page, limit, roles, filters: req.query, formErrors: null, form: {} });
}

async function createPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const { rows, total } = await userModel.list({ page: 1, limit: 20 });
    const roles = await userModel.rolesList();
    return res.status(422).render('users/index', {
      title: 'Usuarios',
      rows,
      total,
      page: 1,
      limit: 20,
      roles,
      filters: {},
      formErrors: errors.mapped(),
      form: req.body,
    });
  }
  const hash = await bcrypt.hash(req.body.password, 12);
  await userModel.createUser({
    nombre: req.body.nombre,
    email: req.body.email,
    password_hash: hash,
    rol_id: Number(req.body.rol_id),
    activo: true,
  });
  res.redirect('/users');
}

async function editGet(req, res) {
  const u = await userModel.findById(req.params.id);
  if (!u) return res.redirect('/users');
  const roles = await userModel.rolesList();
  res.render('users/edit', { title: 'Editar usuario', u, roles });
}

async function updatePost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.redirect('/users');
  await userModel.updateUser(req.params.id, {
    nombre: req.body.nombre,
    email: req.body.email,
    rol_id: Number(req.body.rol_id),
    activo: req.body.activo === 'on' || req.body.activo === 'true',
  });
  res.redirect('/users');
}

async function profileGet(req, res) {
  const u = await userModel.findById(req.user.id);
  res.render('users/profile', { title: 'Mi perfil', u, error: null, ok: false });
}

async function profilePasswordPost(req, res) {
  const errors = validationResult(req);
  const u = await userModel.findById(req.user.id);
  if (!errors.isEmpty()) {
    return res.status(422).render('users/profile', {
      title: 'Mi perfil',
      u,
      error: errors.array()[0].msg,
      ok: false,
    });
  }
  const full = await userModel.findByIdWithPassword(u.id);
  const ok = await bcrypt.compare(req.body.current_password, full.password_hash);
  if (!ok) {
    return res.status(422).render('users/profile', {
      title: 'Mi perfil',
      u,
      error: 'La contraseña actual no es correcta',
      ok: false,
    });
  }
  const hash = await bcrypt.hash(req.body.password, 12);
  await userModel.updatePassword(u.id, hash);
  res.render('users/profile', { title: 'Mi perfil', u, error: null, ok: true });
}

module.exports = { index, createPost, editGet, updatePost, profileGet, profilePasswordPost };
