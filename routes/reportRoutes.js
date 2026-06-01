const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/reportController');

const router = express.Router();

const emailRules = [
  body('to').isEmail().withMessage('Correo inválido'),
  body('format').isIn(['pdf', 'xlsx', 'both']).withMessage('Formato inválido'),
  body('message').optional().trim().isLength({ max: 500 }),
];

router.get('/', ctrl.reportsIndex);
router.get('/inventory', ctrl.inventoryPage);
router.get('/inventory.pdf', ctrl.inventoryPdf);
router.get('/inventory.xlsx', ctrl.inventoryExcel);
router.post('/inventory/email', emailRules, ctrl.inventoryEmailPost);

router.get('/movements', ctrl.movementsPage);
router.get('/movements.pdf', ctrl.movementsPdf);
router.get('/movements.xlsx', ctrl.movementsExcel);
router.post('/movements/email', emailRules, ctrl.movementsEmailPost);

router.get('/clients.pdf', ctrl.clientsPdf);
router.get('/clients.xlsx', ctrl.clientsExcel);
router.post('/clients/email', emailRules, ctrl.clientsEmailPost);

module.exports = router;
