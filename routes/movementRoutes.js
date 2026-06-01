const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/movementController');

const router = express.Router();

router.get('/', ctrl.index);
router.get('/timeline/:productoId', ctrl.timeline);
router.get('/entry', ctrl.entryGet);
router.post(
  '/entry',
  body('producto_id').isInt(),
  body('proveedor_id').isInt(),
  body('tipo_movimiento_id').isInt(),
  body('cantidad').isInt({ min: 1 }),
  body('numero_lote').trim().notEmpty(),
  body('fecha').optional({ values: 'falsy' }),
  body('fecha_ingreso').optional({ values: 'falsy' }),
  body('fecha_vencimiento').optional({ values: 'falsy' }),
  ctrl.entryPost
);
router.get('/exit', ctrl.exitGet);
router.post(
  '/exit',
  body('producto_id').isInt(),
  body('tipo_movimiento_id').isInt(),
  body('cantidad').isInt({ min: 1 }),
  body('fecha').optional({ values: 'falsy' }),
  ctrl.exitPost
);
router.get('/transfer', ctrl.transferGet);
router.post(
  '/transfer',
  body('producto_id').isInt(),
  body('ubicacion_origen_id').isInt(),
  body('ubicacion_destino_id').isInt(),
  body('fecha').optional({ values: 'falsy' }),
  ctrl.transferPost
);

module.exports = router;
