const express = require('express');
const ctrl = require('../controllers/dashboardController');

const router = express.Router();

router.get('/', ctrl.index);
router.get('/charts.json', ctrl.chartsData);
router.get('/notifications/count', ctrl.notificationsCount);
router.get('/notifications', ctrl.notificationsList);
router.post('/notifications/:id/read', ctrl.notificationMark);

module.exports = router;
