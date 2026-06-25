const express = require('express');
const router = express.Router();
const {
  getDashboardStats, getRevenueReport,
  getHolidays, createHoliday,
  getCommunications, createCommunication,
  getDocuments, updateDocument
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/revenue', getRevenueReport);

router.get('/holidays', getHolidays);
router.post('/holidays', createHoliday);

router.get('/communications', getCommunications);
router.post('/communications', createCommunication);

router.get('/documents', getDocuments);
router.put('/documents/:id', updateDocument);

module.exports = router;
