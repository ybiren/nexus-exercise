const repo = require('../repositories/productRepository');

module.exports = {
  listUnsold: () => repo.findAllUnsold(),
  getById: (id) => repo.findById(id),
  listAllAdmin: () => repo.findAllAdmin(),
  createCoupon: (data) => repo.create(data),
  updateCoupon: (id, data) => repo.update(id, data),
  deleteCoupon: (id) => repo.remove(id),
  purchase: (id, reseller_price) => repo.purchaseAtomic(id, reseller_price),
};
