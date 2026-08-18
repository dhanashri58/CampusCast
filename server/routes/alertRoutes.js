const express = require('../config/expressLite');
const router = express.Router();
const alertController = require('../controllers/alertController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.post('/', authenticateToken, requireRole('ADMIN'), alertController.createAlert);
router.get('/', authenticateToken, alertController.getAlerts);
router.get('/:id', authenticateToken, alertController.getAlertById);
router.post('/:id/ack', authenticateToken, alertController.acknowledgeAlert);
router.get('/:id/status', authenticateToken, requireRole('ADMIN'), alertController.getAlertStatus);

module.exports = router;
