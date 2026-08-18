const express = require('../config/expressLite');
const router = express.Router();
const connectionController = require('../controllers/connectionController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.get('/', authenticateToken, requireRole('ADMIN'), connectionController.getConnections);

module.exports = router;
