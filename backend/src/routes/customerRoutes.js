const router = require('express').Router();
const wrap = require('../utils/asyncHandler');
const ctrl = require('../controllers/customerController');

router.get('/products', wrap(ctrl.getProducts));
router.post('/products/:id/purchase', wrap(ctrl.purchaseProduct));

module.exports = router;
