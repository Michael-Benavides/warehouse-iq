const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const ctrl = require('../controllers/authController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/login', ctrl.loginPage);
router.post(
  '/login',
  authLimiter,
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 6 }).withMessage('Contraseña muy corta'),
  ctrl.loginPost
);
router.get('/logout', ctrl.logout);

router.get('/recover', ctrl.recoverPage);
router.post(
  '/recover',
  authLimiter,
  body('email').isEmail().withMessage('Email inválido'),
  ctrl.recoverPost
);

router.get('/reset/:token', ctrl.resetPage);
router.post(
  '/reset/:token',
  body('password').isLength({ min: 8 }).withMessage('Mínimo 8 caracteres'),
  body('password2').custom((v, { req }) => v === req.body.password).withMessage('Las contraseñas no coinciden'),
  ctrl.resetPost
);

module.exports = router;
