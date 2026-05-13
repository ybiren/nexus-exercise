const pool = require('../config/db');

const findAllUnsold = async () => {
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.description, p.image_url, c.minimum_sell_price AS price
     FROM products p JOIN coupons c ON p.id = c.id
     WHERE c.is_sold = false
     ORDER BY p.created_at DESC`
  );
  return rows;
};

const findById = async (id) => {
  const { rows } = await pool.query(
    `SELECT p.*, c.cost_price, c.margin_percentage, c.minimum_sell_price, c.is_sold, c.value_type, c.value
     FROM products p JOIN coupons c ON p.id = c.id
     WHERE p.id = $1`,
    [id]
  );
  return rows[0] || null;
};

const findAllAdmin = async () => {
  const { rows } = await pool.query(
    `SELECT p.*, c.cost_price, c.margin_percentage, c.minimum_sell_price, c.is_sold, c.value_type
     FROM products p JOIN coupons c ON p.id = c.id
     ORDER BY p.created_at DESC`
  );
  return rows;
};

const create = async ({ name, description, image_url, cost_price, margin_percentage, value_type, value }) => {
  const minimum_sell_price = parseFloat(cost_price) * (1 + parseFloat(margin_percentage) / 100);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [product] } = await client.query(
      `INSERT INTO products (name, description, type, image_url)
       VALUES ($1, $2, 'COUPON', $3) RETURNING *`,
      [name, description || null, image_url]
    );
    const { rows: [coupon] } = await client.query(
      `INSERT INTO coupons (id, cost_price, margin_percentage, minimum_sell_price, value_type, value)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [product.id, cost_price, margin_percentage, minimum_sell_price, value_type, value]
    );
    await client.query('COMMIT');
    return { ...product, ...coupon };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const update = async (id, { name, description, image_url, cost_price, margin_percentage, value_type, value }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: [product] } = await client.query(
      `UPDATE products
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           image_url = COALESCE($3, image_url),
           updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [name ?? null, description ?? null, image_url ?? null, id]
    );
    if (!product) {
      await client.query('ROLLBACK');
      return null;
    }

    const hasCouponChanges = [cost_price, margin_percentage, value_type, value].some(v => v !== undefined);
    let coupon;
    if (hasCouponChanges) {
      const { rows: [current] } = await client.query('SELECT * FROM coupons WHERE id = $1', [id]);
      const new_cost = cost_price !== undefined ? parseFloat(cost_price) : parseFloat(current.cost_price);
      const new_margin = margin_percentage !== undefined ? parseFloat(margin_percentage) : parseFloat(current.margin_percentage);
      const new_min = new_cost * (1 + new_margin / 100);
      const { rows: [c] } = await client.query(
        `UPDATE coupons
         SET cost_price = COALESCE($1, cost_price),
             margin_percentage = COALESCE($2, margin_percentage),
             minimum_sell_price = $3,
             value_type = COALESCE($4, value_type),
             value = COALESCE($5, value)
         WHERE id = $6 RETURNING *`,
        [cost_price ?? null, margin_percentage ?? null, new_min, value_type ?? null, value ?? null, id]
      );
      coupon = c;
    } else {
      const { rows: [c] } = await client.query('SELECT * FROM coupons WHERE id = $1', [id]);
      coupon = c;
    }

    await client.query('COMMIT');
    return { ...product, ...coupon };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const remove = async (id) => {
  const { rows } = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
  return rows[0] || null;
};

const purchaseAtomic = async (id, reseller_price) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [coupon] } = await client.query(
      `SELECT c.is_sold, c.minimum_sell_price, c.value_type, c.value
       FROM coupons c WHERE c.id = $1 FOR UPDATE`,
      [id]
    );
    if (!coupon) {
      await client.query('ROLLBACK');
      return { error: 'PRODUCT_NOT_FOUND' };
    }
    if (coupon.is_sold) {
      await client.query('ROLLBACK');
      return { error: 'PRODUCT_ALREADY_SOLD' };
    }
    if (reseller_price !== undefined && parseFloat(reseller_price) < parseFloat(coupon.minimum_sell_price)) {
      await client.query('ROLLBACK');
      return { error: 'RESELLER_PRICE_TOO_LOW' };
    }
    await client.query('UPDATE coupons SET is_sold = true WHERE id = $1', [id]);
    await client.query('COMMIT');
    return {
      value_type: coupon.value_type,
      value: coupon.value,
      final_price: reseller_price !== undefined ? parseFloat(reseller_price) : parseFloat(coupon.minimum_sell_price),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { findAllUnsold, findById, findAllAdmin, create, update, remove, purchaseAtomic };
