const router = require('express').Router();
const { bearerAuth } = require('../middleware/auth');
const wrap = require('../utils/asyncHandler');
const ctrl = require('../controllers/resellerController');

router.use(bearerAuth('RESELLER_TOKEN'));

router.get('/products', wrap(ctrl.getProducts));
router.get('/products/:productId', wrap(ctrl.getProduct));
router.post('/products/:productId/purchase', wrap(ctrl.purchaseProduct));

module.exports = router;
