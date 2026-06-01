const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/userController');

const router = express.Router();

router.get('/', ctrl.index);
router.get('/:id/edit', ctrl.editGet);
router.post(
  '/',
  body('nombre').trim().notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 8 }),
  body('rol_id').isInt(),
  ctrl.createPost
);
router.put(
  '/:id',
  body('nombre').trim().notEmpty(),
  body('email').isEmail(),
  body('rol_id').isInt(),
  ctrl.updatePost
);
router.post(
  '/:id',
  body('nombre').trim().notEmpty(),
  body('email').isEmail(),
  body('rol_id').isInt(),
  ctrl.updatePost
);

module.exports = router;
