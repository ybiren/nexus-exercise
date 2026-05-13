const service = require('../services/productService');

const formatProduct = (p, includeValue = false) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  type: p.type,
  image_url: p.image_url,
  cost_price: parseFloat(p.cost_price),
  margin_percentage: parseFloat(p.margin_percentage),
  minimum_sell_price: parseFloat(p.minimum_sell_price),
  is_sold: p.is_sold,
  value_type: p.value_type,
  ...(includeValue && { value: p.value }),
  created_at: p.created_at,
  updated_at: p.updated_at,
});

const getProducts = async (req, res) => {
  const products = await service.listAllAdmin();
  res.json(products.map(p => formatProduct(p)));
};

const getProduct = async (req, res) => {
  const product = await service.getById(req.params.id);
  if (!product) {
    return res.status(404).json({ error_code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
  }
  res.json(formatProduct(product, true));
};

const createProduct = async (req, res) => {
  const { name, description, image_url, cost_price, margin_percentage, value_type, value } = req.body;

  const parsedCost = parseFloat(cost_price);
  const parsedMargin = parseFloat(margin_percentage);

  if (!name || !image_url || isNaN(parsedCost) || isNaN(parsedMargin) || !value_type || !value) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'Missing required fields: name, image_url, cost_price, margin_percentage, value_type, value' });
  }
  if (!['STRING', 'IMAGE'].includes(value_type)) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'value_type must be STRING or IMAGE' });
  }
  if (parsedCost < 0 || parsedMargin < 0) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'cost_price and margin_percentage must be >= 0' });
  }

  const product = await service.createCoupon({ name, description, image_url, cost_price, margin_percentage, value_type, value });
  res.status(201).json(formatProduct(product, true));
};

const updateProduct = async (req, res) => {
  const { name, description, image_url, cost_price, margin_percentage, value_type, value } = req.body;

  if (value_type !== undefined && !['STRING', 'IMAGE'].includes(value_type)) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'value_type must be STRING or IMAGE' });
  }
  if (cost_price !== undefined && parseFloat(cost_price) < 0) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'cost_price must be >= 0' });
  }
  if (margin_percentage !== undefined && parseFloat(margin_percentage) < 0) {
    return res.status(400).json({ error_code: 'VALIDATION_ERROR', message: 'margin_percentage must be >= 0' });
  }

  const product = await service.updateCoupon(req.params.id, { name, description, image_url, cost_price, margin_percentage, value_type, value });
  if (!product) {
    return res.status(404).json({ error_code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
  }
  res.json(formatProduct(product, true));
};

const deleteProduct = async (req, res) => {
  const result = await service.deleteCoupon(req.params.id);
  if (!result) {
    return res.status(404).json({ error_code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
  }
  res.status(204).send();
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct };
