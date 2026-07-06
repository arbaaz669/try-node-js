const express = require('express');
const router = express.Router();

const {
  categoryListCreate,
  categoryDetail,
  categoryNames
} = require('../../controllers/inventory/category.controller');

const authMiddleware = require('../../middleware/auth.middleware');


router.get('/names', authMiddleware, categoryNames);
// LIST + CREATE + BULK DELETE
router.route('/')
  .get(authMiddleware, categoryListCreate)
  .post(authMiddleware, categoryListCreate)
  .delete(authMiddleware, categoryListCreate);

// DETAIL
router.route(':id')
  .get(authMiddleware, categoryDetail)
  .patch(authMiddleware, categoryDetail)
  .delete(authMiddleware, categoryDetail);

// NAMES


module.exports = router;