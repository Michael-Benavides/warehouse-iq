const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/supplierController');

const router = express.Router();

const v = [
  body('nombre').trim().notEmpty(),
  body('ruc_nit').optional({ values: 'falsy' }).trim(),
  body('telefono').optional({ values: 'falsy' }).trim(),
  body('email').optional({ values: 'falsy' }).isEmail(),
];

router.get('/api/search', ctrl.searchApi);
router.get('/', ctrl.index);
router.get('/:id', ctrl.detail);
router.post('/', ...v, ctrl.createPost);
router.put('/:id', ...v, ctrl.updatePost);
router.post('/:id', ...v, ctrl.updatePost);

module.exports = router;
