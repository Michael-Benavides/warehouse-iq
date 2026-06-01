const productModel = require('../models/productModel');
const movementModel = require('../models/movementModel');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { validationResult } = require('express-validator');
const { sendMail } = require('../config/mailer');
const reportFiles = require('../utils/reportFiles');

const REPORT_LABELS = {
  inventory: 'Inventario',
  movements: 'Movimientos',
  clients: 'Clientes / Fidelización',
};

function reportFiltersFromBody(body, keys) {
  const f = {};
  keys.forEach((k) => {
    if (body[k] != null && body[k] !== '') f[k] = body[k];
  });
  return f;
}

function redirectWithMailStatus(res, returnTo, status, detail) {
  const params = new URLSearchParams({ mail: status });
  if (detail) params.set('mailDetail', String(detail).slice(0, 200));
  const sep = returnTo.includes('?') ? '&' : '?';
  res.redirect(`${returnTo}${sep}${params.toString()}`);
}

async function sendReportEmail(req, res, { type, returnTo, filterKeys }) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return redirectWithMailStatus(res, returnTo, 'invalid');
  }

  const filters = reportFiltersFromBody(req.body, filterKeys);
  const format = req.body.format || 'pdf';
  const to = req.body.to.trim();
  const message = (req.body.message || '').trim();
  const label = REPORT_LABELS[type] || 'Reporte';

  try {
    const { attachments, rowCount } = await reportFiles.buildAttachments(type, format, filters);
    if (!attachments.length) {
      return redirectWithMailStatus(res, returnTo, 'invalid');
    }

    const result = await sendMail({
      to,
      subject: `${process.env.SYSTEM_NAME || 'WarehouseIQ'} — Reporte de ${label}`,
      text: message || `Adjunto reporte de ${label} (${rowCount} registros).`,
      html: `<p>${message || `Adjunto encontrará el reporte de <strong>${label}</strong> (${rowCount} registros).`}</p>
             <p style="color:#666;font-size:12px;">Enviado desde ${process.env.SYSTEM_NAME || 'WarehouseIQ'}.</p>`,
      attachments,
    });

    if (result.ok) {
      return redirectWithMailStatus(res, returnTo, 'ok');
    }
    if (result.skipped || result.code === 'no-config') {
      return redirectWithMailStatus(res, returnTo, 'no-config', result.hint);
    }
    if (result.code === 'auth') {
      return redirectWithMailStatus(res, returnTo, 'auth', result.hint);
    }
    return redirectWithMailStatus(res, returnTo, 'error', result.hint);
  } catch (e) {
    console.error('[report email]', e);
    return redirectWithMailStatus(res, returnTo, 'error', e.message);
  }
}

async function reportsIndex(req, res) {
  res.render('reports/index', { title: 'Reportes' });
}

async function inventoryPage(req, res) {
  const { rows } = await productModel.list({ page: 1, limit: 5000, q: req.query.q, categoria_id: req.query.categoria_id });
  res.render('reports/inventory', {
    title: 'Reporte de inventario',
    rows,
    filters: req.query,
    categorias: await productModel.categoriasActivas(),
    mailStatus: req.query.mail || null,
    mailDetail: req.query.mailDetail || null,
  });
}

async function movementsPage(req, res) {
  const { rows } = await movementModel.list({
    page: 1,
    limit: 5000,
    producto_id: req.query.producto_id,
    tipo_movimiento_id: req.query.tipo_movimiento_id,
    desde: req.query.desde,
    hasta: req.query.hasta,
  });
  const tipos = await movementModel.tipos();
  const { rows: productos } = await productModel.list({ page: 1, limit: 500, activo: 'true' });
  res.render('reports/movements', {
    title: 'Reporte de movimientos',
    rows,
    tipos,
    productos,
    filters: req.query,
    mailStatus: req.query.mail || null,
    mailDetail: req.query.mailDetail || null,
  });
}

async function inventoryPdf(req, res) {
  const { rows } = await productModel.list({ page: 1, limit: 5000, q: req.query.q, categoria_id: req.query.categoria_id });
  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=inventario.pdf');
  doc.pipe(res);
  doc.fillColor('#6C3DE3').fontSize(18).text(process.env.SYSTEM_NAME || 'WarehouseIQ', { align: 'center' });
  doc.moveDown();
  doc.fillColor('#111').fontSize(12).text('Reporte de inventario actual', { align: 'center' });
  doc.moveDown();
  rows.forEach((p) => {
    doc
      .fontSize(10)
      .fillColor('#333')
      .text(`${p.codigo} — ${p.nombre} | Stock: ${p.stock_actual} | Mín: ${p.stock_minimo} | Cat: ${p.categoria_nombre}`);
  });
  doc.end();
}

async function inventoryExcel(req, res) {
  const { rows } = await productModel.list({ page: 1, limit: 5000, q: req.query.q, categoria_id: req.query.categoria_id });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Inventario');
  ws.columns = [
    { header: 'Código', key: 'codigo', width: 16 },
    { header: 'Nombre', key: 'nombre', width: 32 },
    { header: 'Categoría', key: 'categoria_nombre', width: 20 },
    { header: 'Stock', key: 'stock_actual', width: 10 },
    { header: 'Mínimo', key: 'stock_minimo', width: 10 },
    { header: 'Unidad', key: 'unidad_medida', width: 10 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF6C3DE3' },
  };
  rows.forEach((r) => ws.addRow(r));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=inventario.xlsx');
  await wb.xlsx.write(res);
  res.end();
}

async function movementsPdf(req, res) {
  const { rows } = await movementModel.list({
    page: 1,
    limit: 5000,
    producto_id: req.query.producto_id,
    tipo_movimiento_id: req.query.tipo_movimiento_id,
    desde: req.query.desde,
    hasta: req.query.hasta,
  });
  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=movimientos.pdf');
  doc.pipe(res);
  doc.fillColor('#1E3A8A').fontSize(18).text(process.env.SYSTEM_NAME || 'WarehouseIQ', { align: 'center' });
  doc.moveDown();
  doc.fillColor('#111').fontSize(12).text('Historial de movimientos', { align: 'center' });
  doc.moveDown();
  rows.forEach((m) => {
    doc
      .fontSize(9)
      .fillColor('#333')
      .text(
        `${m.fecha?.toISOString?.().slice(0, 10) || m.fecha} | ${m.producto_codigo} | ${m.tipo_nombre} | Cant: ${m.cantidad} | Usuario: ${m.usuario_nombre}`
      );
  });
  doc.end();
}

async function movementsExcel(req, res) {
  const { rows } = await movementModel.list({
    page: 1,
    limit: 5000,
    producto_id: req.query.producto_id,
    tipo_movimiento_id: req.query.tipo_movimiento_id,
    desde: req.query.desde,
    hasta: req.query.hasta,
  });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Movimientos');
  ws.columns = [
    { header: 'Fecha', key: 'fecha', width: 12 },
    { header: 'Producto', key: 'producto_nombre', width: 28 },
    { header: 'Tipo', key: 'tipo_nombre', width: 22 },
    { header: 'Flujo', key: 'tipo_flujo', width: 10 },
    { header: 'Cantidad', key: 'cantidad', width: 10 },
    { header: 'Usuario', key: 'usuario_nombre', width: 22 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E3A8A' },
  };
  rows.forEach((r) =>
    ws.addRow({
      ...r,
      fecha: r.fecha instanceof Date ? r.fecha.toISOString().slice(0, 10) : String(r.fecha).slice(0, 10),
    })
  );
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=movimientos.xlsx');
  await wb.xlsx.write(res);
  res.end();
}

async function clientsPdf(req, res) {
  const { rows } = await require('../models/clientModel').list({
    page: 1,
    limit: 2000,
    q: req.query.q,
    nivel: req.query.nivel,
  });
  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=clientes.pdf');
  doc.pipe(res);
  doc.fillColor('#7C3AED').fontSize(18).text('Reporte de clientes', { align: 'center' });
  doc.moveDown();
  rows.forEach((c) => {
    doc.fontSize(10).fillColor('#333').text(`${c.nombre} | ${c.identificacion || '-'} | Nivel: ${c.nivel_fidelidad} | Puntos: ${c.puntos_fidelizacion}`);
  });
  doc.end();
}

async function clientsExcel(req, res) {
  const { rows } = await require('../models/clientModel').list({
    page: 1,
    limit: 2000,
    q: req.query.q,
    nivel: req.query.nivel,
  });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Clientes');
  ws.columns = [
    { header: 'Nombre', key: 'nombre', width: 28 },
    { header: 'ID', key: 'identificacion', width: 16 },
    { header: 'Email', key: 'email', width: 26 },
    { header: 'Nivel', key: 'nivel_fidelidad', width: 14 },
    { header: 'Puntos', key: 'puntos_fidelizacion', width: 10 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF7C3AED' },
  };
  rows.forEach((r) => ws.addRow(r));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=clientes.xlsx');
  await wb.xlsx.write(res);
  res.end();
}

async function inventoryEmailPost(req, res) {
  return sendReportEmail(req, res, {
    type: 'inventory',
    returnTo: '/reports/inventory',
    filterKeys: ['q', 'categoria_id'],
  });
}

async function movementsEmailPost(req, res) {
  return sendReportEmail(req, res, {
    type: 'movements',
    returnTo: '/reports/movements',
    filterKeys: ['producto_id', 'tipo_movimiento_id', 'desde', 'hasta'],
  });
}

async function clientsEmailPost(req, res) {
  const returnTo = req.body.returnTo || '/loyalty/report';
  return sendReportEmail(req, res, {
    type: 'clients',
    returnTo,
    filterKeys: ['q', 'nivel'],
  });
}

module.exports = {
  reportsIndex,
  inventoryPage,
  movementsPage,
  inventoryPdf,
  inventoryExcel,
  movementsPdf,
  movementsExcel,
  clientsPdf,
  clientsExcel,
  inventoryEmailPost,
  movementsEmailPost,
  clientsEmailPost,
};
