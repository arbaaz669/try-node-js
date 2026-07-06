const express = require('express');
const router = express.Router();

const inventoryController = require('../../controllers/inventory/inventory.controller');

// (Optional) middleware
const authMiddleware = require('../../middleware/auth.middleware');
/**
 * INVENTORY ROUTES
 */

// List inventory (with filters + pagination)
router.get(
  '/',
  authMiddleware,
  inventoryController.listInventory
);

// Dropdown list
router.get(
  '/dropdown',
  authMiddleware,
  inventoryController.listInventoryDropdown
);

// Get single inventory
router.get(
  '/:id',
  authMiddleware,
  inventoryController.getInventory
);

// Create inventory
router.post(
  '/create',
  authMiddleware,
  inventoryController.createInventory
);

// Update inventory
router.patch(
  '/update/:id',
  authMiddleware,
  inventoryController.updateInventory
);

// Delete inventory
router.delete(
  '/delete/:id',
  authMiddleware,
  inventoryController.deleteInventory
);

// Bulk delete
router.delete(
  '/bulk/delete',
  authMiddleware,
  inventoryController.bulkDeleteInventory
);

module.exports = router;