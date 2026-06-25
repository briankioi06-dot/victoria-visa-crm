const express = require('express');
const router = express.Router();
const {
  getTemplates, createTemplate, updateTemplate, deleteTemplate,
  getCampaigns, createCampaign, updateCampaign, getBirthdayClients
} = require('../controllers/campaignsController');
const { protect } = require('../middleware/auth');

router.use(protect);

// Email Templates
router.get('/templates', getTemplates);
router.post('/templates', createTemplate);
router.put('/templates/:id', updateTemplate);
router.delete('/templates/:id', deleteTemplate);

// Campaigns
router.get('/', getCampaigns);
router.post('/', createCampaign);
router.put('/:id', updateCampaign);

// Birthday automation
router.get('/birthdays', getBirthdayClients);

module.exports = router;
