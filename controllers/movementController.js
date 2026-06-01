const { validationResult } = require('express-validator');
const pool = require('../config/database');
const productModel = require('../models/productModel');
const movementModel = require('../models/movementModel');
const batchModel = require('../models/batchModel');
const configModel = require('../models/configModel');
const { refreshStockAlerts, syncClienteNivel } = require('../utils/loyalty');
const clientModel = require('../models/clientModel');
const { recordAudit } = require('../utils/audit');

async function tiposMap() {
  const rows = await movementModel.tipos();
  const byName = {};
  rows.forEach((r) => {
    byName[r.nombre] = r;
  });
  return byName;
}

async function index(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 30);
  const { rows, total } = await movementModel.list({
    page,
    limit,
    producto_id: req.query.producto_id,
    tipo_movimiento_id: req.query.tipo_movimiento_id,
    desde: req.query.desde,
    hasta: req.query.hasta,
  });
  const tipos = await movementModel.tipos();
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  res.render('movements/index', { title: 'Movimientos', rows, total, page, limit, tipos, productos, filters: req.query });
}

async function timeline(req, res) {
  const p = await productModel.findById(req.params.productoId);
  if (!p) return res.status(404).send('Producto no encontrado');
  const rows = await movementModel.timelineByProduct(p.id);
  res.render('movements/timeline', { title: `Historial — ${p.nombre}`, p, rows });
}

async function entryGet(req, res) {
  const tipos = (await movementModel.tipos()).filter((t) => t.tipo === 'entrada');
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  const proveedores = (await require('../models/supplierModel').list({ page: 1, limit: 200 })).rows;
  res.render('movements/entry', { title: 'Entrada de inventario', tipos, productos, proveedores, errors: null, form: {} });
}

async function entryPost(req, res) {
  const errors = validationResult(req);
  const tipos = (await movementModel.tipos()).filter((t) => t.tipo === 'entrada');
  const proveedores = (await require('../models/supplierModel').list({ page: 1, limit: 200 })).rows;
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  if (!errors.isEmpty()) {
    return res.status(422).render('movements/entry', {
      title: 'Entrada de inventario',
      tipos,
      productos,
      proveedores,
      errors: errors.mapped(),
      form: req.body,
    });
  }
  const productoId = Number(req.body.producto_id);
  const cantidad = Number(req.body.cantidad);
  const tipoMovId = Number(req.body.tipo_movimiento_id);
  const proveedorId = Number(req.body.proveedor_id);
  const p = await productModel.findById(productoId);
  const tm = await movementModel.findTipoById(tipoMovId);
  if (!p || !tm || tm.tipo !== 'entrada') {
    return res.status(422).render('movements/entry', {
      title: 'Entrada de inventario',
      tipos,
      productos,
      proveedores,
      errors: { general: { msg: 'Datos inválidos' } },
      form: req.body,
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const stockAnt = p.stock_actual;
    const stockNuevo = stockAnt + cantidad;
    let loteRow = await batchModel.findByProductAndLote(productoId, req.body.numero_lote);
    if (!loteRow) {
      loteRow = await batchModel.create(client, {
        producto_id: productoId,
        numero_lote: req.body.numero_lote,
        fecha_ingreso: req.body.fecha_ingreso || new Date(),
        fecha_vencimiento: req.body.fecha_vencimiento || null,
        cantidad,
      });
    } else {
      await batchModel.incrementQuantity(client, loteRow.id, cantidad);
      loteRow = (await client.query(`SELECT * FROM lotes WHERE id = $1`, [loteRow.id])).rows[0];
    }
    await client.query(`UPDATE productos SET stock_actual = $2, updated_at = NOW() WHERE id = $1`, [
      productoId,
      stockNuevo,
    ]);
    await movementModel.createMovement(client, {
      producto_id: productoId,
      lote_id: loteRow.id,
      tipo_movimiento_id: tipoMovId,
      cantidad,
      stock_anterior: stockAnt,
      stock_nuevo: stockNuevo,
      proveedor_id: proveedorId,
      cliente_id: null,
      usuario_id: req.user.id,
      observaciones: req.body.observaciones,
      fecha: req.body.fecha || new Date(),
    });
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  await refreshStockAlerts(productoId);
  await recordAudit(req, {
    accion: 'Entrada de inventario',
    entidad: 'movimientos',
    entidad_id: productoId,
    resumen: `${p.codigo}: +${cantidad} uds (stock ${stockAnt} → ${stockNuevo})`,
    datos_nuevos: {
      producto: p.nombre,
      codigo: p.codigo,
      cantidad,
      tipo: tm.nombre,
      lote: req.body.numero_lote,
    },
  });
  res.redirect('/movements');
}

async function exitGet(req, res) {
  const tipos = (await movementModel.tipos()).filter((t) => t.tipo === 'salida' && t.nombre !== 'Traslado');
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  const { rows: clientes } = await clientModel.list({ page: 1, limit: 300 });
  res.render('movements/exit', { title: 'Salida de inventario', tipos, productos, clientes, errors: null, form: {} });
}

async function exitPost(req, res) {
  const errors = validationResult(req);
  const tipos = (await movementModel.tipos()).filter((t) => t.tipo === 'salida' && t.nombre !== 'Traslado');
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  const { rows: clientes } = await clientModel.list({ page: 1, limit: 300 });
  if (!errors.isEmpty()) {
    return res.status(422).render('movements/exit', {
      title: 'Salida de inventario',
      tipos,
      productos,
      clientes,
      errors: errors.mapped(),
      form: req.body,
    });
  }
  const productoId = Number(req.body.producto_id);
  const cantidad = Number(req.body.cantidad);
  const tipoMovId = Number(req.body.tipo_movimiento_id);
  const clienteId = req.body.cliente_id ? Number(req.body.cliente_id) : null;
  const p = await productModel.findById(productoId);
  const tm = await movementModel.findTipoById(tipoMovId);
  if (!p || !tm || tm.tipo !== 'salida') {
    return res.status(422).render('movements/exit', {
      title: 'Salida de inventario',
      tipos,
      productos,
      clientes,
      errors: { general: { msg: 'Datos inválidos' } },
      form: req.body,
    });
  }
  if (p.stock_actual < cantidad) {
    return res.status(422).render('movements/exit', {
      title: 'Salida de inventario',
      tipos,
      productos,
      clientes,
      errors: { cantidad: { msg: 'Stock insuficiente' } },
      form: req.body,
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let remaining = cantidad;
    const lots = await batchModel.fifoLotsForProduct(client, productoId);
    let stockAnt = p.stock_actual;
    let firstLoteId = null;
    for (const lot of lots) {
      if (remaining <= 0) break;
      const take = Math.min(lot.cantidad, remaining);
      await batchModel.setQuantity(client, lot.id, lot.cantidad - take);
      if (!firstLoteId) firstLoteId = lot.id;
      remaining -= take;
    }
    if (remaining > 0) {
      throw new Error('FIFO insuficiente');
    }
    const stockNuevo = stockAnt - cantidad;
    await client.query(`UPDATE productos SET stock_actual = $2, updated_at = NOW() WHERE id = $1`, [
      productoId,
      stockNuevo,
    ]);
    await movementModel.createMovement(client, {
      producto_id: productoId,
      lote_id: firstLoteId,
      tipo_movimiento_id: tipoMovId,
      cantidad,
      stock_anterior: stockAnt,
      stock_nuevo: stockNuevo,
      proveedor_id: null,
      cliente_id: clienteId,
      usuario_id: req.user.id,
      observaciones: req.body.observaciones,
      fecha: req.body.fecha || new Date(),
    });
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    return res.status(422).render('movements/exit', {
      title: 'Salida de inventario',
      tipos,
      productos,
      clientes,
      errors: { general: { msg: e.message || 'No se pudo registrar la salida' } },
      form: req.body,
    });
  } finally {
    client.release();
  }

  let ptsGanados = 0;
  if (clienteId && tm.nombre === 'Venta') {
    const cfg = await configModel.get('loyalty_points_per_sale_unit');
    ptsGanados = Math.floor(cantidad * Number(cfg?.valor || 1));
    if (ptsGanados > 0) {
      await clientModel.adjustPoints(clienteId, ptsGanados);
      await syncClienteNivel(clienteId);
    }
  }

  await refreshStockAlerts(productoId);
  const cliente = clienteId ? await clientModel.findById(clienteId) : null;
  await recordAudit(req, {
    accion: tm.nombre === 'Venta' ? 'Venta / salida' : 'Salida de inventario',
    entidad: 'movimientos',
    entidad_id: productoId,
    resumen: `${p.codigo}: −${cantidad} uds${cliente ? ` · ${cliente.nombre}` : ''}${ptsGanados ? ` (+${ptsGanados} pts)` : ''}`,
    datos_nuevos: {
      producto: p.nombre,
      codigo: p.codigo,
      cantidad,
      tipo: tm.nombre,
      cliente: cliente?.nombre,
      puntos_otorgados: ptsGanados,
    },
  });
  res.redirect('/movements');
}

async function transferGet(req, res) {
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  const ubicaciones = await require('../models/locationModel').allActive();
  res.render('movements/transfer', { title: 'Traslado entre ubicaciones', productos, ubicaciones, errors: null, form: {} });
}

async function transferPost(req, res) {
  const errors = validationResult(req);
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  const ubicaciones = await require('../models/locationModel').allActive();
  if (!errors.isEmpty()) {
    return res.status(422).render('movements/transfer', {
      title: 'Traslado entre ubicaciones',
      productos,
      ubicaciones,
      errors: errors.mapped(),
      form: req.body,
    });
  }
  const productoId = Number(req.body.producto_id);
  const origen = Number(req.body.ubicacion_origen_id);
  const destino = Number(req.body.ubicacion_destino_id);
  const p = await productModel.findById(productoId);
  if (!p || p.ubicacion_id !== origen || origen === destino) {
    return res.status(422).render('movements/transfer', {
      title: 'Traslado entre ubicaciones',
      productos,
      ubicaciones,
      errors: { general: { msg: 'Ubicación de origen no coincide con el producto' } },
      form: req.body,
    });
  }
  const tipos = await tiposMap();
  const tipoTraslado = tipos['Traslado'];
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`UPDATE productos SET ubicacion_id = $2, updated_at = NOW() WHERE id = $1`, [
      productoId,
      destino,
    ]);
    await movementModel.createMovement(client, {
      producto_id: productoId,
      lote_id: null,
      tipo_movimiento_id: tipoTraslado.id,
      cantidad: p.stock_actual,
      stock_anterior: p.stock_actual,
      stock_nuevo: p.stock_actual,
      proveedor_id: null,
      cliente_id: null,
      usuario_id: req.user.id,
      observaciones: `Traslado de ubicación ${origen} → ${destino}. ${req.body.observaciones || ''}`,
      fecha: req.body.fecha || new Date(),
    });
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  const uOrigen = ubicaciones.find((u) => u.id === origen);
  const uDestino = ubicaciones.find((u) => u.id === destino);
  await recordAudit(req, {
    accion: 'Traslado de ubicación',
    entidad: 'movimientos',
    entidad_id: productoId,
    resumen: `${p.codigo}: ${uOrigen?.nombre || origen} → ${uDestino?.nombre || destino}`,
    datos_nuevos: { producto: p.nombre, codigo: p.codigo, origen: uOrigen?.nombre, destino: uDestino?.nombre },
  });
  res.redirect('/movements');
}

module.exports = {
  index,
  timeline,
  entryGet,
  entryPost,
  exitGet,
  exitPost,
  transferGet,
  transferPost,
};
