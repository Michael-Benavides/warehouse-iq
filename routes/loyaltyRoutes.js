const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/loyaltyController');
const report = require('../controllers/reportController');

const router = express.Router();

router.get('/', ctrl.index);
router.post(
  '/redeem',
  body('cliente_id').isInt(),
  body('puntos_canjeados').isInt({ min: 1 }),
  body('recompensa').trim().notEmpty(),
  ctrl.redeemPost
);
router.get('/report', ctrl.report);
router.get('/report.pdf', report.clientsPdf);
router.get('/report.xlsx', report.clientsExcel);

module.exports = router;
