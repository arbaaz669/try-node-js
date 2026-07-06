const express = require('express');
const router = express.Router();
const controller = require('../controllers/company.controller');

router.get('/', controller.listCompanies);
router.get('/dropdown', controller.listCompaniesDropdown);
router.get('/:id', controller.getCompany);
router.post('/create', controller.createCompany);
router.patch('/update/:id', controller.updateCompany);
router.delete('/delete/:id', controller.deleteCompany);
router.delete('/', controller.bulkDeleteCompany);

module.exports = router;