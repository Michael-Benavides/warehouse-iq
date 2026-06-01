const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/productController');

const router = express.Router();

const productValidators = [
  body('codigo').trim().notEmpty(),
  body('nombre').trim().notEmpty(),
  body('categoria_id').isInt(),
  body('precio_compra').isFloat({ min: 0 }),
  body('precio_venta').isFloat({ min: 0 }),
  body('unidad_medida').trim().notEmpty(),
  body('stock_minimo').isInt({ min: 0 }),
];

router.get('/', ctrl.index);
router.get('/api/search', ctrl.searchApi);
router.get('/create', ctrl.createGet);
router.post('/create', ...productValidators, body('stock_actual').optional().isInt({ min: 0 }), ctrl.createPost);
router.get('/:id/lotes', ctrl.batches);
router.get('/:id/edit', ctrl.editGet);
router.put('/:id', ...productValidators, ctrl.editPost);
router.post('/:id', ...productValidators, ctrl.editPost);
router.delete('/:id', ctrl.destroy);
router.post('/:id/delete', ctrl.destroy);

module.exports = router;
