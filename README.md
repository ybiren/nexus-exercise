# Nexus — Digital Coupon Marketplace

A backend system for a digital marketplace that sells coupon-based products through two channels: direct customers (via frontend) and external resellers (via REST API).

## Stack

- **Backend**: Node.js + Express
- **Database**: PostgreSQL 16
- **Frontend**: Vanilla HTML/JS (served by Express)
- **Infrastructure**: Docker + Docker Compose

---

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose

### 1. Clone and configure

```bash
git clone <repo-url>
cd nexus-ex
cp .env.example .env   # optional — defaults are set in docker-compose.yml
```

### 2. Run

```bash
docker compose up --build
```

The app will be available at **http://localhost:3000**.

> On first startup, the DB schema is applied automatically. No manual migrations needed.

### 3. Stop

```bash
docker compose down          # keep data
docker compose down -v       # also delete DB volume
```

---

## Default Tokens (for development)

| Role     | Token                   |
|----------|-------------------------|
| Admin    | `admin-secret-token`    |
| Reseller | `reseller-secret-token` |

Change these in `docker-compose.yml` (or your `.env` file) before deploying.

---

## Frontend

Open **http://localhost:3000** in your browser.

- **Customer tab** — browse and purchase available coupons (no auth required)
- **Admin tab** — enter the admin token to create/view/delete coupons

---

## API Reference

### Authentication

Reseller and Admin endpoints require a Bearer token:

```
Authorization: Bearer <token>
```

---

### Reseller API — `GET /api/v1/products`

List all unsold products (no cost/margin data exposed).

```bash
curl http://localhost:3000/api/v1/products \
  -H "Authorization: Bearer reseller-secret-token"
```

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "Amazon $100 Coupon",
    "description": "Gift card",
    "image_url": "https://...",
    "price": 100.00
  }
]
```

---

### Reseller API — `GET /api/v1/products/:productId`

Get a single product by ID.

```bash
curl http://localhost:3000/api/v1/products/<id> \
  -H "Authorization: Bearer reseller-secret-token"
```

**404** if not found.

---

### Reseller API — `POST /api/v1/products/:productId/purchase`

Purchase a product. `reseller_price` must be ≥ `minimum_sell_price`.

```bash
curl -X POST http://localhost:3000/api/v1/products/<id>/purchase \
  -H "Authorization: Bearer reseller-secret-token" \
  -H "Content-Type: application/json" \
  -d '{"reseller_price": 120.00}'
```

**Response 200:**
```json
{
  "product_id": "uuid",
  "final_price": 120.00,
  "value_type": "STRING",
  "value": "ABCD-1234"
}
```

**Error codes:**

| Code | HTTP | Description |
|---|---|---|
| `PRODUCT_NOT_FOUND` | 404 | Product does not exist |
| `PRODUCT_ALREADY_SOLD` | 409 | Product already sold |
| `RESELLER_PRICE_TOO_LOW` | 400 | `reseller_price` < `minimum_sell_price` |
| `UNAUTHORIZED` | 401 | Missing or invalid token |

---

### Admin API — `POST /api/admin/products`

Create a coupon. `minimum_sell_price` is calculated server-side.

```bash
curl -X POST http://localhost:3000/api/admin/products \
  -H "Authorization: Bearer admin-secret-token" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Amazon $100 Coupon",
    "description": "Gift card redeemable on Amazon",
    "image_url": "https://example.com/amazon.png",
    "cost_price": 80,
    "margin_percentage": 25,
    "value_type": "STRING",
    "value": "ABCD-1234-EFGH"
  }'
```

`minimum_sell_price = cost_price × (1 + margin_percentage / 100)` → **100.00**

---

### Admin API — `GET /api/admin/products`

List all products (includes cost/margin data, excludes coupon value).

```bash
curl http://localhost:3000/api/admin/products \
  -H "Authorization: Bearer admin-secret-token"
```

---

### Admin API — `GET /api/admin/products/:id`

Get a single product including its coupon value.

---

### Admin API — `PUT /api/admin/products/:id`

Partially update a product. Only include fields you want to change.

```bash
curl -X PUT http://localhost:3000/api/admin/products/<id> \
  -H "Authorization: Bearer admin-secret-token" \
  -H "Content-Type: application/json" \
  -d '{"margin_percentage": 30}'
```

`minimum_sell_price` is recalculated automatically whenever `cost_price` or `margin_percentage` changes.

---

### Admin API — `DELETE /api/admin/products/:id`

Delete a product. Returns **204 No Content**.

---

### Customer API (used by frontend)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/customer/products` | List unsold products |
| `POST` | `/api/customer/products/:id/purchase` | Purchase at `minimum_sell_price` |

No authentication required. Customers cannot override price.

---

## Project Structure

```
nexus-ex/
├── docker-compose.yml
├── .env.example
├── README.md
└── backend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── app.js
        ├── config/db.js
        ├── db/schema.sql
        ├── middleware/auth.js
        ├── utils/asyncHandler.js
        ├── repositories/productRepository.js
        ├── services/productService.js
        ├── controllers/
        │   ├── adminController.js
        │   ├── resellerController.js
        │   └── customerController.js
        ├── routes/
        │   ├── adminRoutes.js
        │   ├── resellerRoutes.js
        │   └── customerRoutes.js
        └── public/
            └── index.html
```

## Design Decisions

- **Pricing is server-only**: `minimum_sell_price` is computed from `cost_price × (1 + margin_percentage / 100)`. Clients cannot submit it.
- **Atomic purchases**: `SELECT ... FOR UPDATE` inside a transaction prevents double-selling under concurrent requests.
- **Coupon value hidden until purchase**: The reseller/customer list endpoints never return `value`. It is only returned in the purchase response.
- **Separate selling channels**: Reseller validates `reseller_price ≥ minimum_sell_price`. Customer always pays `minimum_sell_price`. Both channels are atomic.
- **Extensible product type**: The `products.type` column and separate `coupons` table allow additional product types to be added without schema changes to the base entity.
