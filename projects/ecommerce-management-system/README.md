# Riwaaj Market — E-Commerce Management System

A full-stack portfolio demonstration built with **Node.js, Express 5, SQLite and vanilla HTML/CSS/JavaScript**. It does not require MySQL, XAMPP or a separate database server.

## Requirements
- Node.js **22.13+** (Node.js 24 recommended; uses the built-in `node:sqlite` module)
- Internet access for the first dependency installation

## Start the application
1. Open a terminal in this project folder.
2. Install dependencies: `npm install`
3. Start the server: `npm start`
4. Open: http://localhost:3000

The application creates `store.db` automatically and inserts sample products on first run. Keep the terminal open while using the app.

## Demo admin login
- Email: `admin@demo.com`
- Password: `Demo123!`

## Storefront features
- Responsive storefront and product cards
- Product detail view
- Search, category filters and sorting
- Shopping bag with quantity changes and remove action
- Checkout form and order confirmation
- Shipping calculation (Rs. 250; free for orders of Rs. 5,000+)
- Stock validation and automatic stock reduction

## Admin features
- Session-based demo admin sign-in
- Overview dashboard: product, order, customer, revenue, pending and low-stock metrics
- Recent orders and best-selling products
- Product create, edit and delete
- Order list, order detail and status updates
- Customer directory with order counts and total spend

## API overview
Public:
- `GET /api/products`
- `GET /api/products/:id`
- `GET /api/categories`
- `POST /api/orders`

Admin (session required):
- `POST /api/admin/login`
- `POST /api/admin/logout`
- `GET /api/admin/summary`
- `GET /api/admin/products`
- `POST /api/admin/products`
- `PUT /api/admin/products/:id`
- `DELETE /api/admin/products/:id`
- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `PATCH /api/admin/orders/:id`
- `GET /api/admin/customers`

## Important production limitations
This is a portfolio/demo application, not a production-ready commercial store. The demo admin credentials are intentionally visible and must be replaced. Before public deployment, implement password hashing and environment-based credentials, CSRF protection, rate limiting, secure production session storage, stronger validation, HTTPS, privacy/terms pages, backups, and a real payment provider. Checkout currently records a demo order and **does not collect payment**. Product image URLs are optional and externally hosted; sample products use designed typographic placeholders.
