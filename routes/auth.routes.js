const express = require('express');
const router = express.Router();
const { signIn ,currentUser} = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.post('/signin/', signIn);
router.get('/user/me/',authMiddleware, currentUser);

module.exports = router;