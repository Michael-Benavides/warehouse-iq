const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/settingsController');

const router = express.Router();

router.get('/', ctrl.index);
router.put(
  '/',
  body('date_format').notEmpty(),
  body('currency').notEmpty(),
  body('default_units').notEmpty(),
  body('default_stock_min').toInt().isInt({ min: 0 }),
  body('system_name').notEmpty(),
  ctrl.save
);
router.post(
  '/',
  body('date_format').notEmpty(),
  body('currency').notEmpty(),
  body('default_units').notEmpty(),
  body('default_stock_min').toInt().isInt({ min: 0 }),
  body('system_name').notEmpty(),
  ctrl.save
);

module.exports = router;
