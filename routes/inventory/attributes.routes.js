const express = require('express');
const router = express.Router();

const controller = require('../../controllers/inventory/attibutes.controller');


// LIST + CREATE + BULK DELETE
router.get('/', controller.getAttributes);
router.post('/', controller.createAttribute);
router.delete('/', controller.deleteAttributes);


// DROPDOWN
router.get('/dropdown', controller.getAttributeDropdown);


// DETAIL ROUTES
router.get('/:id', controller.getAttributeById);
router.patch('/:id', controller.updateAttribute);
router.delete('/:id', controller.deleteAttribute);

module.exports = router;