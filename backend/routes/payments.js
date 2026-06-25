const express = require('express');
const router = express.Router();
const { getPayments, createPayment, updatePayment, deletePayment } = require('../controllers/paymentsController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect);
router.get('/', getPayments);
router.post('/', requireRole('Super Admin', 'Manager', 'Finance'), createPayment);
router.put('/:id', requireRole('Super Admin', 'Manager', 'Finance'), updatePayment);
router.delete('/:id', requireRole('Super Admin'), deletePayment);

module.exports = router;
