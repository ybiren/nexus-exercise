const service = require('../services/productService');

const getProducts = async (req, res) => {
  const products = await service.listUnsold();
  res.json(products.map(p => ({
    id: p.id,
    name: p.name,
    description: p.description,
    image_url: p.image_url,
    price: parseFloat(p.price),
  })));
};

const getProduct = async (req, res) => {
  const product = await service.getById(req.params.productId);
  if (!product) {
    return res.status(404).json({ error_code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
  }
  res.json({
    id: product.id,
    name: product.name,
    description: product.description,
    image_url: product.image_url,
    price: parseFloat(product.minimum_sell_price),
  });
};

const purchaseProduct = async (req, res) => {
  const { reseller_price } = req.body;
  if (reseller_price === undefined || reseller_price === null) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'reseller_price is required' });
  }

  const result = await service.purchase(req.params.productId, reseller_price);

  if (result.error === 'PRODUCT_NOT_FOUND') {
    return res.status(404).json({ error_code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
  }
  if (result.error === 'PRODUCT_ALREADY_SOLD') {
    return res.status(409).json({ error_code: 'PRODUCT_ALREADY_SOLD', message: 'Product already sold' });
  }
  if (result.error === 'RESELLER_PRICE_TOO_LOW') {
    return res.status(400).json({ error_code: 'RESELLER_PRICE_TOO_LOW', message: 'reseller_price is below minimum sell price' });
  }

  res.json({
    product_id: req.params.productId,
    final_price: result.final_price,
    value_type: result.value_type,
    value: result.value,
  });
};

module.exports = { getProducts, getProduct, purchaseProduct };
