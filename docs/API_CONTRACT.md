# API contract (draft, for the Laravel backend)

Base: `/api/v1`, JSON, Sanctum cookie auth. Roles: `buyer`, `seller`, `admin` (admin sub-roles: super admin, finance, support, catalogue, operations). Money is integer PKR. Lists accept `page`, `per_page`, `q`, `sort`, plus filters named below.

## Auth
- `POST /login`, `POST /logout`, `GET /me`, `POST /password/forgot`, `POST /password/reset`

## Buyer (`/buyer/...`)
- `GET /overview`
- `GET /orders?status=`, `GET /orders/{id}`, `POST /orders/{id}/shipments/{sid}/cancel`
- `GET /returns`, `POST /returns` (order item, type return|exchange, reason)
- `GET /saved`, `DELETE /saved/{productId}`
- `GET /reviews/pending`, `GET /reviews`, `POST /reviews`, `PATCH /reviews/{id}`
- `GET|POST /addresses`, `PATCH|DELETE /addresses/{id}`, `POST /addresses/{id}/default`
- `GET|POST /tickets`, `POST /tickets/{id}/messages`
- `GET /notifications`, `POST /notifications/read`
- `PATCH /profile`, `PATCH /preferences`, `DELETE /account`

## Seller (`/seller/...`)
- `GET /overview`, `GET /analytics?range=`
- `GET /orders?status=`, `GET /orders/{id}`, `POST /orders/{id}/status` (confirm, pack, courier, shipped, delivered, cancel)
- `GET|POST /products`, `GET|PATCH|DELETE /products/{id}`, `POST /products/{id}/submit`, `POST /uploads`
- `GET /inventory`, `PATCH /inventory/{productId}` (stock per size)
- `GET /returns`, `POST /returns/{id}/decision` (approve, reject, received, refunded)
- `GET /reviews`, `POST /reviews/{id}/reply`
- `GET|POST /coupons`, `PATCH /coupons/{id}`, `POST /sales` (discount on products)
- `GET /earnings`, `GET /payouts`, `POST /payouts/request`
- `GET|PUT /delivery-charges` (per city, `other_cities`)
- `GET|PATCH /shop`, `GET|POST /tickets`, `PATCH /settings`

## Admin (`/admin/...`)
- `GET /overview`, `GET /reports?range=&metric=`, `GET /reports/export`
- `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/shipments/{sid}/status`
- `GET /sellers`, `GET /sellers/{id}`, `POST /sellers/{id}/approve|reject|suspend|reinstate`, `PATCH /sellers/{id}/commission`
- `GET /buyers`, `POST /buyers/{id}/block|unblock`
- `GET /products`, `POST /products/{id}/approve|reject|feature|hide`
- `GET /returns`, `POST /returns/{id}/decision`
- `GET|POST|PATCH|DELETE /catalogue/{categories|occasions|collections}`
- `GET|POST|PATCH|DELETE /homepage/slides|campaigns|deals`, `POST /homepage/slides/reorder`
- `GET /reviews`, `POST /reviews/{id}/publish|hide|flag`
- `GET /payments/couriers`, `POST /payments/couriers/{id}/remit`
- `GET /payouts`, `POST /payouts/{id}/approve|send|fail`, `PATCH /settings/payout-schedule`
- `GET|POST|PATCH /coupons`, `GET /subscribers`, `POST /campaigns/email`, `GET /subscribers/export`
- `GET /tickets`, `POST /tickets/{id}/messages`, `PATCH /tickets/{id}`
- `GET|PUT /delivery/cities`, `GET|PUT /delivery/couriers`
- `GET|POST|PATCH|DELETE /staff`, `GET /audit` (every write above creates an audit row)
- `GET|PATCH /settings`

## Core tables (MySQL)
users, sellers, buyers, products, product_variants, product_images, orders, order_shipments (one per seller), order_items, order_status_events, returns, reviews, review_replies, payouts, payout_items, courier_batches, coupons, coupon_redemptions, tickets, ticket_messages, notifications, addresses, saved_items, delivery_rates (seller x city), cities, couriers, categories, occasions, collections, hero_slides, campaigns, subscribers, staff, audit_logs, settings.
