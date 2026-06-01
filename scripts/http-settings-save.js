require('dotenv').config();

const BASE = process.env.SYSTEM_URL || 'http://localhost:3000';

async function loginCookie() {
  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      email: 'admin@warehouse.com',
      password: 'Admin123!',
    }),
    redirect: 'manual',
  });
  const raw = loginRes.headers.getSetCookie?.() || [];
  return raw.map((c) => c.split(';')[0]).join('; ');
}

async function main() {
  const cookies = await loginCookie();

  const saveRes = await fetch(`${BASE}/settings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: cookies,
    },
    body: new URLSearchParams({
      mail_user: 'browser-sim@gmail.com',
      mail_pass: 'abcdefghijklmnop',
      mail_host: 'smtp.gmail.com',
      mail_port: '587',
      system_name: 'WarehouseIQ',
      date_format: 'DD/MM/YYYY',
      currency: 'PEN',
      default_units: 'UND,KG,L,M3',
      default_stock_min: '5',
    }),
    redirect: 'manual',
  });
  console.log('Save (POST only)', saveRes.status, saveRes.headers.get('location'));

  const pageRes = await fetch(`${BASE}/settings?mail_saved=1`, {
    headers: { Cookie: cookies },
  });
  const html = await pageRes.text();
  const hasEstado = html.includes('Estado guardado');
  const hasCorreoSi = html.includes('correo s') && html.includes('contrase');
  const hasListo = html.includes('Listo: el sistema puede enviar');
  const hasFalta = html.includes('Falta configurar Gmail');
  console.log('Page has Estado guardado:', hasEstado);
  console.log('Page snippet:', html.match(/Estado guardado:[^<]*/)?.[0] || 'NOT FOUND');
  console.log('Listo:', hasListo, 'Falta:', hasFalta);

  const pool = require('../config/database');
  const r = await pool.query('SELECT clave, valor FROM configuracion WHERE clave = $1', ['mail_user']);
  console.log('mail_user in DB:', r.rows[0]?.valor);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
