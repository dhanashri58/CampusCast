const express = require('../config/expressLite');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken } = require('../middleware/authMiddleware');

router.get('/', authenticateToken, userController.getUsers);
router.get('/online', authenticateToken, userController.getOnlineUsers);

module.exports = router;
