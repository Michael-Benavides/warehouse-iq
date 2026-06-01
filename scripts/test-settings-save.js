require('dotenv').config();
const configModel = require('../models/configModel');
const pool = require('../config/database');

async function testDirectSet() {
  await configModel.set('mail_user', 'testsave@gmail.com', 'test');
  await configModel.set('mail_pass', 'abcdefghijklmnop', 'test');
  await configModel.set('mail_host', 'smtp.gmail.com', 'test');
  await configModel.set('mail_port', '587', 'test');
  const r = await pool.query("SELECT clave FROM configuracion WHERE clave LIKE 'mail%'");
  console.log('After direct set:', r.rows.map((x) => x.clave));
}

async function testSaveHandler() {
  const { validationResult } = require('express-validator');
  const ctrl = require('../controllers/settingsController');

  const body = {
    mail_user: 'handler@gmail.com',
    mail_pass: 'abcdefghijklmnop',
    mail_host: 'smtp.gmail.com',
    mail_port: '587',
    system_name: 'WarehouseIQ',
    date_format: 'DD/MM/YYYY',
    currency: 'PEN',
    default_units: 'UND,KG',
    default_stock_min: '5',
  };

  const req = { body, query: {} };
  let redirectUrl = null;
  let statusCode = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    render() {
      console.log('Rendered with status', statusCode, 'errors likely');
    },
    redirect(url) {
      redirectUrl = url;
    },
  };

  // Run validators like the route
  const { body: bodyRules } = require('express-validator');
  const rules = [
    bodyRules('date_format').notEmpty(),
    bodyRules('currency').notEmpty(),
    bodyRules('default_units').notEmpty(),
    bodyRules('default_stock_min').isInt({ min: 0 }),
    bodyRules('system_name').notEmpty(),
  ];
  for (const rule of rules) {
    await rule.run(req);
  }

  await ctrl.save(req, res);
  console.log('Save handler redirect:', redirectUrl, 'status:', statusCode);

  const r = await pool.query("SELECT clave FROM configuracion WHERE clave LIKE 'mail%'");
  console.log('Mail keys after handler:', r.rows.map((x) => x.clave));
}

(async () => {
  try {
    await testDirectSet();
    await testSaveHandler();
  } catch (e) {
    console.error('FAIL', e);
  }
  await pool.end();
})();
