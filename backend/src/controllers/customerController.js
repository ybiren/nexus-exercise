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

const purchaseProduct = async (req, res) => {
  const result = await service.purchase(req.params.id, undefined);

  if (result.error === 'PRODUCT_NOT_FOUND') {
    return res.status(404).json({ error_code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
  }
  if (result.error === 'PRODUCT_ALREADY_SOLD') {
    return res.status(409).json({ error_code: 'PRODUCT_ALREADY_SOLD', message: 'Product already sold' });
  }

  res.json({
    product_id: req.params.id,
    final_price: result.final_price,
    value_type: result.value_type,
    value: result.value,
  });
};

module.exports = { getProducts, purchaseProduct };
