const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/clientController');

const router = express.Router();

const v = [
  body('nombre').trim().notEmpty(),
  body('identificacion').optional().trim(),
  body('email').optional().isEmail(),
  body('telefono').optional().trim(),
];

router.get('/', ctrl.index);
router.get('/:id', ctrl.detail);
router.post('/', ...v, ctrl.createPost);
router.put('/:id', ...v, body('nivel_fidelidad').notEmpty(), ctrl.updatePost);
router.post('/:id', ...v, body('nivel_fidelidad').notEmpty(), ctrl.updatePost);

module.exports = router;
