const express = require('express');
const router = express.Router();

const supplierController = require('../../controllers/inventory/supplier.controller');
const authMiddleware = require('../../middleware/auth.middleware');

router.post('/create', authMiddleware, supplierController.createSupplier);

router.get('/', authMiddleware, supplierController.listSuppliers);

router.get('/dropdown', authMiddleware, supplierController.dropdownSuppliers);

router.get('/:id', authMiddleware, supplierController.getSupplier);

router.patch('/update/:id', authMiddleware, supplierController.updateSupplier);

router.delete('/delete/:id', authMiddleware, supplierController.deleteSupplier);

router.delete('/bulk/delete/', authMiddleware, supplierController.bulkDeleteSupplier);

module.exports = router;