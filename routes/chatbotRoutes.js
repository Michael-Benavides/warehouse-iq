const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/chatbotController');

const router = express.Router();

router.get('/', ctrl.chatPage);
router.post('/message', body('message').trim().notEmpty().isLength({ max: 4000 }), ctrl.chatApi);

module.exports = router;
