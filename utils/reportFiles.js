const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const productModel = require('../models/productModel');
const movementModel = require('../models/movementModel');
const clientModel = require('../models/clientModel');

function pdfToBuffer(build) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    build(doc);
    doc.end();
  });
}

function formatDate(d) {
  if (!d) return '';
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}

async function fetchInventoryRows(filters) {
  const { rows } = await productModel.list({
    page: 1,
    limit: 5000,
    q: filters.q,
    categoria_id: filters.categoria_id,
  });
  return rows;
}

async function fetchMovementRows(filters) {
  const { rows } = await movementModel.list({
    page: 1,
    limit: 5000,
    producto_id: filters.producto_id,
    tipo_movimiento_id: filters.tipo_movimiento_id,
    desde: filters.desde,
    hasta: filters.hasta,
  });
  return rows;
}

async function fetchClientRows(filters) {
  const { rows } = await clientModel.list({
    page: 1,
    limit: 2000,
    q: filters.q,
    nivel: filters.nivel,
  });
  return rows;
}

async function inventoryPdfBuffer(rows) {
  const name = process.env.SYSTEM_NAME || 'WarehouseIQ';
  return pdfToBuffer((doc) => {
    doc.fillColor('#6C3DE3').fontSize(18).text(name, { align: 'center' });
    doc.moveDown();
    doc.fillColor('#111').fontSize(12).text('Reporte de inventario actual', { align: 'center' });
    doc.moveDown();
    rows.forEach((p) => {
      doc
        .fontSize(10)
        .fillColor('#333')
        .text(
          `${p.codigo} — ${p.nombre} | Stock: ${p.stock_actual} | Mín: ${p.stock_minimo} | Cat: ${p.categoria_nombre}`
        );
    });
  });
}

async function inventoryExcelBuffer(rows) {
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
  styleHeaderRow(ws);
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function movementsPdfBuffer(rows) {
  const name = process.env.SYSTEM_NAME || 'WarehouseIQ';
  return pdfToBuffer((doc) => {
    doc.fillColor('#1E3A8A').fontSize(18).text(name, { align: 'center' });
    doc.moveDown();
    doc.fillColor('#111').fontSize(12).text('Historial de movimientos', { align: 'center' });
    doc.moveDown();
    rows.forEach((m) => {
      doc
        .fontSize(9)
        .fillColor('#333')
        .text(
          `${formatDate(m.fecha)} | ${m.producto_codigo} | ${m.tipo_nombre} | Cant: ${m.cantidad} | Usuario: ${m.usuario_nombre}`
        );
    });
  });
}

async function movementsExcelBuffer(rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Movimientos');
  ws.columns = [
    { header: 'Fecha', key: 'fecha', width: 12 },
    { header: 'Producto', key: 'producto_nombre', width: 28 },
    { header: 'Tipo', key: 'tipo_nombre', width: 22 },
    { header: 'Cantidad', key: 'cantidad', width: 10 },
    { header: 'Usuario', key: 'usuario_nombre', width: 22 },
  ];
  styleHeaderRow(ws, 'FF1E3A8A');
  rows.forEach((r) => ws.addRow({ ...r, fecha: formatDate(r.fecha) }));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function clientsPdfBuffer(rows) {
  return pdfToBuffer((doc) => {
    doc.fillColor('#7C3AED').fontSize(18).text('Reporte de clientes', { align: 'center' });
    doc.moveDown();
    rows.forEach((c) => {
      doc
        .fontSize(10)
        .fillColor('#333')
        .text(`${c.nombre} | ${c.identificacion || '-'} | Nivel: ${c.nivel_fidelidad} | Puntos: ${c.puntos_fidelizacion}`);
    });
  });
}

async function clientsExcelBuffer(rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Clientes');
  ws.columns = [
    { header: 'Nombre', key: 'nombre', width: 28 },
    { header: 'ID', key: 'identificacion', width: 16 },
    { header: 'Email', key: 'email', width: 26 },
    { header: 'Nivel', key: 'nivel_fidelidad', width: 14 },
    { header: 'Puntos', key: 'puntos_fidelizacion', width: 10 },
  ];
  styleHeaderRow(ws, 'FF7C3AED');
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function styleHeaderRow(ws, color = 'FF6C3DE3') {
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
}

async function buildAttachments(type, format, filters) {
  const attachments = [];
  let rows;
  if (type === 'inventory') {
    rows = await fetchInventoryRows(filters);
    if (format === 'pdf' || format === 'both') {
      attachments.push({ filename: 'inventario.pdf', content: await inventoryPdfBuffer(rows), contentType: 'application/pdf' });
    }
    if (format === 'xlsx' || format === 'both') {
      attachments.push({
        filename: 'inventario.xlsx',
        content: await inventoryExcelBuffer(rows),
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
  } else if (type === 'movements') {
    rows = await fetchMovementRows(filters);
    if (format === 'pdf' || format === 'both') {
      attachments.push({ filename: 'movimientos.pdf', content: await movementsPdfBuffer(rows), contentType: 'application/pdf' });
    }
    if (format === 'xlsx' || format === 'both') {
      attachments.push({
        filename: 'movimientos.xlsx',
        content: await movementsExcelBuffer(rows),
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
  } else if (type === 'clients') {
    rows = await fetchClientRows(filters);
    if (format === 'pdf' || format === 'both') {
      attachments.push({ filename: 'clientes.pdf', content: await clientsPdfBuffer(rows), contentType: 'application/pdf' });
    }
    if (format === 'xlsx' || format === 'both') {
      attachments.push({
        filename: 'clientes.xlsx',
        content: await clientsExcelBuffer(rows),
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
  }
  return { attachments, rowCount: rows?.length || 0 };
}

module.exports = {
  fetchInventoryRows,
  fetchMovementRows,
  fetchClientRows,
  inventoryPdfBuffer,
  inventoryExcelBuffer,
  movementsPdfBuffer,
  movementsExcelBuffer,
  clientsPdfBuffer,
  clientsExcelBuffer,
  buildAttachments,
};
