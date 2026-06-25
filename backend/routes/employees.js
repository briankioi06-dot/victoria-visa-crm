const express = require('express');
const router = express.Router();
const { getEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee } = require('../controllers/employeesController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect);
router.get('/', getEmployees);
router.get('/:id', getEmployeeById);
router.post('/', requireRole('Super Admin', 'Manager'), createEmployee);
router.put('/:id', requireRole('Super Admin', 'Manager'), updateEmployee);
router.delete('/:id', requireRole('Super Admin'), deleteEmployee);

module.exports = router;
