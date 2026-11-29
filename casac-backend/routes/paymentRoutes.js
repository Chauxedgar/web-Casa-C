const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const verifyToken = require('../middlewares/authMiddleware');

router.post('/create-preference', verifyToken, paymentController.createPremiumPreference);
router.post('/activate-premium', verifyToken, paymentController.activatePremiumPlan);

module.exports = router;