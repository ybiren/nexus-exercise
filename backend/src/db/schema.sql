CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  type VARCHAR(50) NOT NULL DEFAULT 'COUPON',
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  cost_price NUMERIC(10,2) NOT NULL CHECK (cost_price >= 0),
  margin_percentage NUMERIC(5,2) NOT NULL CHECK (margin_percentage >= 0),
  minimum_sell_price NUMERIC(10,2) NOT NULL,
  is_sold BOOLEAN NOT NULL DEFAULT FALSE,
  value_type VARCHAR(10) NOT NULL CHECK (value_type IN ('STRING', 'IMAGE')),
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coupons_is_sold ON coupons(is_sold);
