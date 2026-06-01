const express = require('express');
const ctrl = require('../controllers/auditController');

const router = express.Router();

router.get('/', ctrl.index);

module.exports = router;
