const express = require("express");
const authMiddleware = require('../../middleware/auth.middleware');
const {
  createProduct,
  getProducts,
  updateProduct,
  deleteProduct,
  bulkDeleteProducts,
  getProductById,
  searchProducts,
} = require("../../controllers/inventory/product.controller");

const router = express.Router();

router.get("/",authMiddleware, getProducts);
router.post("/",authMiddleware, createProduct);
router.delete("/",authMiddleware, bulkDeleteProducts);

router.get("/search",authMiddleware, searchProducts);

router.get("/:id",authMiddleware, getProductById);
router.patch("/:id",authMiddleware, updateProduct);
router.delete("/:id",authMiddleware, deleteProduct);

module.exports = router;