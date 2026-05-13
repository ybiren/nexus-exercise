const router = require('express').Router();
const { bearerAuth } = require('../middleware/auth');
const wrap = require('../utils/asyncHandler');
const ctrl = require('../controllers/adminController');

router.use(bearerAuth('ADMIN_TOKEN'));

router.get('/products', wrap(ctrl.getProducts));
router.get('/products/:id', wrap(ctrl.getProduct));
router.post('/products', wrap(ctrl.createProduct));
router.put('/products/:id', wrap(ctrl.updateProduct));
router.delete('/products/:id', wrap(ctrl.deleteProduct));

module.exports = router;
