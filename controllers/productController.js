const { validationResult } = require('express-validator');
const productModel = require('../models/productModel');
const locationModel = require('../models/locationModel');
const batchModel = require('../models/batchModel');
const { refreshStockAlerts } = require('../utils/loyalty');
const { recordAudit } = require('../utils/audit');

function stockLevel(p) {
  if (p.stock_minimo <= 0) return p.stock_actual > 0 ? 'ok' : 'bajo';
  const ratio = p.stock_actual / p.stock_minimo;
  if (p.stock_actual <= p.stock_minimo) return 'bajo';
  if (ratio <= 1.5) return 'medio';
  return 'ok';
}

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const { rows, total } = await productModel.list({
    page,
    limit,
    q: req.query.q,
    categoria_id: req.query.categoria_id,
    activo: req.query.activo,
    stock: req.query.stock,
  });
  const categorias = await productModel.categoriasActivas();
  res.render('products/index', { title: 'Productos', rows, total, page, limit, categorias, filters: req.query, stockLevel });
}

async function searchApi(req, res) {
  const { rows } = await productModel.list({
    page: 1,
    limit: 15,
    q: req.query.q,
    activo: 'true',
  });
  res.json(rows);
}

async function createGet(req, res) {
  const categorias = await productModel.categoriasActivas();
  const ubicaciones = await locationModel.allActive();
  const cfg = await require('../models/configModel').get('default_stock_min');
  res.render('products/create', { title: 'Nuevo producto', categorias, ubicaciones, defaultMin: cfg?.valor || '5' });
}

async function createPost(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const categorias = await productModel.categoriasActivas();
    const ubicaciones = await locationModel.allActive();
    return res.status(422).render('products/create', {
      title: 'Nuevo producto',
      categorias,
      ubicaciones,
      defaultMin: req.body.stock_minimo,
      errors: errors.mapped(),
      form: req.body,
    });
  }
  const dup = await productModel.findByCodigo(req.body.codigo);
  if (dup) {
    const categorias = await productModel.categoriasActivas();
    const ubicaciones = await locationModel.allActive();
    return res.status(422).render('products/create', {
      title: 'Nuevo producto',
      categorias,
      ubicaciones,
      defaultMin: req.body.stock_minimo,
      errors: { codigo: { msg: 'Código ya registrado' } },
      form: req.body,
    });
  }
  const p = await productModel.create({
    codigo: req.body.codigo,
    nombre: req.body.nombre,
    descripcion: req.body.descripcion,
    categoria_id: Number(req.body.categoria_id),
    precio_compra: Number(req.body.precio_compra),
    precio_venta: Number(req.body.precio_venta),
    unidad_medida: req.body.unidad_medida,
    stock_actual: Number(req.body.stock_actual || 0),
    stock_minimo: Number(req.body.stock_minimo),
    ubicacion_id: req.body.ubicacion_id ? Number(req.body.ubicacion_id) : null,
    activo: true,
  });
  await refreshStockAlerts(p.id);
  await recordAudit(req, {
    accion: 'Producto creado',
    entidad: 'productos',
    entidad_id: p.id,
    resumen: `${p.codigo} — ${p.nombre} (stock inicial ${p.stock_actual})`,
    datos_nuevos: { codigo: p.codigo, nombre: p.nombre, stock_actual: p.stock_actual },
  });
  res.redirect('/products');
}

async function editGet(req, res) {
  const p = await productModel.findById(req.params.id);
  if (!p) return res.status(404).send('No encontrado');
  const categorias = await productModel.categoriasActivas();
  const ubicaciones = await locationModel.allActive();
  res.render('products/edit', { title: 'Editar producto', p, categorias, ubicaciones });
}

async function editPost(req, res) {
  const errors = validationResult(req);
  const p = await productModel.findById(req.params.id);
  if (!p) return res.status(404).send('No encontrado');
  if (!errors.isEmpty()) {
    const categorias = await productModel.categoriasActivas();
    const ubicaciones = await locationModel.allActive();
    return res.status(422).render('products/edit', {
      title: 'Editar producto',
      p: { ...p, ...req.body, id: p.id },
      categorias,
      ubicaciones,
      errors: errors.mapped(),
    });
  }
  const dup = await productModel.findByCodigo(req.body.codigo, p.id);
  if (dup) {
    const categorias = await productModel.categoriasActivas();
    const ubicaciones = await locationModel.allActive();
    return res.status(422).render('products/edit', {
      title: 'Editar producto',
      p: { ...p, ...req.body },
      categorias,
      ubicaciones,
      errors: { codigo: { msg: 'Código ya registrado' } },
    });
  }
  await productModel.update(p.id, {
    codigo: req.body.codigo,
    nombre: req.body.nombre,
    descripcion: req.body.descripcion,
    categoria_id: Number(req.body.categoria_id),
    precio_compra: Number(req.body.precio_compra),
    precio_venta: Number(req.body.precio_venta),
    unidad_medida: req.body.unidad_medida,
    stock_minimo: Number(req.body.stock_minimo),
    ubicacion_id: req.body.ubicacion_id ? Number(req.body.ubicacion_id) : null,
    activo: req.body.activo === 'on' || req.body.activo === 'true',
  });
  await refreshStockAlerts(p.id);
  await recordAudit(req, {
    accion: 'Producto actualizado',
    entidad: 'productos',
    entidad_id: p.id,
    resumen: `${req.body.codigo} — ${req.body.nombre}`,
    datos_anteriores: { codigo: p.codigo, nombre: p.nombre, stock_minimo: p.stock_minimo },
    datos_nuevos: { codigo: req.body.codigo, nombre: req.body.nombre, stock_minimo: req.body.stock_minimo },
  });
  res.redirect('/products');
}

async function destroy(req, res) {
  const p = await productModel.findById(req.params.id);
  if (!p) return res.redirect('/products');
  const hasM = await productModel.hasMovements(p.id);
  if (hasM) {
    await productModel.update(p.id, {
      codigo: p.codigo,
      nombre: p.nombre,
      descripcion: p.descripcion,
      categoria_id: p.categoria_id,
      precio_compra: p.precio_compra,
      precio_venta: p.precio_venta,
      unidad_medida: p.unidad_medida,
      stock_minimo: p.stock_minimo,
      ubicacion_id: p.ubicacion_id,
      activo: false,
    });
  } else {
    const pool = require('../config/database');
    await pool.query(`DELETE FROM lotes WHERE producto_id = $1`, [p.id]);
    await pool.query(`DELETE FROM productos WHERE id = $1`, [p.id]);
  }
  await recordAudit(req, {
    accion: hasM ? 'Producto desactivado' : 'Producto eliminado',
    entidad: 'productos',
    entidad_id: p.id,
    resumen: `${p.codigo} — ${p.nombre}`,
    datos_anteriores: { codigo: p.codigo, nombre: p.nombre, activo: p.activo },
  });
  res.redirect('/products');
}

async function batches(req, res) {
  const p = await productModel.findById(req.params.id);
  if (!p) return res.status(404).send('No encontrado');
  const lotes = await batchModel.listByProduct(p.id);
  res.render('products/batches', { title: `Lotes — ${p.nombre}`, p, lotes });
}

module.exports = {
  index,
  searchApi,
  createGet,
  createPost,
  editGet,
  editPost,
  destroy,
  stockLevel,
  batches,
};
