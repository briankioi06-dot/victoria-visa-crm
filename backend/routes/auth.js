const express = require('express');
const router = express.Router();
const { login, register, getMe, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/login', login);
router.post('/register', protect, register); // only logged-in admins can register new users
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);

module.exports = router;
