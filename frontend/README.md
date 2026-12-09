# 🛍️ Electronics E-Commerce Application

An advanced full-stack e-commerce application for electronics, built with a modern tech stack focused on performance, scalability, security, and a smooth user experience.

- ⚙️ Backend: Node.js + NestJS 11
- 💻 Frontend: React 19 + TypeScript + Vite+
- 🗄️ Database: PostgreSQL + Redis
- 🐇 Messaging: RabbitMQ (event-driven architecture for heavy background tasks, such as notifications, orders, etc)
- 💳 Payments: Stripe
- 🤖 CI/CD: GitHub Actions

## Main Menu

- [Overview](#overview)
- [Features](#features)
- [Payments with Stripe](#payments-with-stripe)
- [Responsiveness](#responsiveness)
- [Tech Stack](#tech-stack)
- [Screenshots](#screenshots)
- [Setup Instructions](#setup-instructions)
- [Available Scripts](#available-scripts)
- [Testing](#testing)
- [CI/CD](#cicd)
- [Demo](#demo)
- [Author](#author)

---

## Overview

This application supports two roles: User and Admin, and provides a complete shopping flow from browsing products to secure online payment and order management. The backend handles authentication, product and inventory logic, cart and wishlist operations, Stripe payment processing, order processing, notifications, and infrastructure services. The frontend provides the shopping experience, dashboard UI, and user interactions.

The backend is organized as a modular monolith: feature modules live under `backend/src` (auth, products, carts, wishlists, orders, users), while shared infrastructure (RabbitMQ, payments, notifications) and common utilities are packaged in `backend/libs` (`infrastructure` and `common`).

---

## Features

### User Functionality

- 🔐 Authentication: register, login, and password recovery via email, address, or phone-based flows
- 🛒 Shop: browse products and categories, view product details, and discover inventory quickly
- 📦 Cart: add, update, remove, and review items with live totals
- ❤️ Wishlist: save favorite products for later
- 🔎 Search & Filter: search by name, category, and price range
- 💳 Checkout & Payments: pay securely online, with card details handled by Stripe
- 🧾 Orders: place orders, review order history, and manage order details including cancellation windows
- ⚙️ Profile: manage personal details and interface preferences, including theme support

### Admin Functionality

- 📦 Product Management: create, update, archive, and remove product listings
- 📃 Order Management: monitor customer orders and update statuses such as Pending or Shipped
- 💰 Payment Visibility: track the payment state of each order
- 🧾 Export: download order lists as XML for external integrations
- 🌐 Dashboard: responsive admin dashboard optimized for desktop, tablet, and mobile layouts

### Platform & Security

- 🔒 Password hashing with bcrypt and JWT-based sessions delivered via cookies
- 🛡️ Security headers (Helmet), request validation (class-validator), and rate limiting (NestJS Throttler)
- ⚡ Redis caching for fast reads and performance
- 🐇 Event-driven architecture with RabbitMQ: welcome, order-confirmation, and password-reset emails plus Stripe webhook order creation are handled asynchronously
- 📝 Structured request and application logging with Pino
- 🖼️ Cloud image storage and delivery through Cloudinary
- ✉️ Transactional emails through Resend

---

## Payments with Stripe

Payments are integrated on the backend using the official [Stripe Node.js SDK](https://github.com/stripe/stripe-node). Sensitive card data never touches the application servers; it is handled entirely by Stripe, which keeps the project out of the heaviest PCI compliance scope.

- Order totals are calculated on the server from the stored product prices, never trusted from the client
- Payment results are linked back to the corresponding order so its status stays in sync
- Stripe webhook events are published to RabbitMQ and processed asynchronously, decoupling payment handling from the HTTP request cycle
- Stripe keys are read from environment variables (see [Setup Instructions](#setup-instructions))
- Use Stripe **test mode** keys and [test cards](https://docs.stripe.com/testing) during development

---

## Responsiveness

The application is fully responsive and optimized for:

- ✅ Mobile
- ✅ Tablets
- ✅ Desktops

It uses Tailwind CSS 4 with Flexbox and Grid utilities, along with conditional rendering patterns to ensure a smooth experience across screen sizes.

---

## Tech Stack

### Frontend

| Technology                                                  | Purpose                                                                |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| [React 19](https://react.dev/)                              | UI library for building the interactive storefront and admin dashboard |
| [Vite+](https://viteplus.dev/)                              | Unified toolchain (dev server, build, check, preview) built on Vite    |
| [TypeScript](https://www.typescriptlang.org/)               | Strong typing for safer frontend development                           |
| [Zustand](https://zustand-demo.pmnd.rs/)                    | Client-side state management for auth, UI state, and theme             |
| [TanStack Query v5](https://tanstack.com/query/latest)      | Fetching, caching, and syncing server data in the client               |
| [TanStack Router](https://tanstack.com/router/latest)       | Type-safe route handling with file-based route generation              |
| [TanStack Form](https://tanstack.com/form/latest)           | Structured form state and validation workflows                         |
| [Zod 4](https://zod.dev/)                                   | Runtime validation for form data and API inputs                        |
| [Tailwind CSS 4](https://tailwindcss.com/)                  | Utility-first styling via the `@tailwindcss/vite` plugin               |
| [Axios](https://axios-http.com/)                            | HTTP client for communicating with the backend API                     |
| [Lucide React](https://lucide.dev/)                         | Modern icon set for product and app UI                                 |
| [React Toastify](https://fkhadra.github.io/react-toastify/) | Clean toast notifications for user feedback                            |

### Backend

| Technology                                                               | Purpose                                                              |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| [Node.js](https://nodejs.org/)                                           | JavaScript runtime that powers the API server                        |
| [NestJS 11](https://nestjs.com/)                                         | Progressive Node.js framework for scalable backend architecture      |
| [TypeScript](https://www.typescriptlang.org/)                            | Type-safe application code across services and modules               |
| [PostgreSQL](https://www.postgresql.org/)                                | Relational database for persistent application data                  |
| [Drizzle ORM](https://orm.drizzle.team/)                                 | Type-safe SQL database access, migrations, and Drizzle Studio        |
| [node-postgres (pg)](https://node-postgres.com/)                         | PostgreSQL client driver                                             |
| [Redis](https://redis.io/) + [ioredis](https://github.com/redis/ioredis) | In-memory caching and fast session or performance enhancement        |
| [RabbitMQ](https://www.rabbitmq.com/) (`rabbitmq-client`)                | Message broker for async notifications and Stripe webhook processing |
| [Stripe](https://stripe.com/docs/api?lang=node)                          | Online payment processing                                            |
| [JWT](https://jwt.io/) (`@nestjs/jwt`)                                   | Secure authentication and session token management                   |
| [bcrypt](https://github.com/kelektiv/node.bcrypt.js)                     | Secure password hashing                                              |
| [cookie-parser](https://github.com/expressjs/cookie-parser)              | Cookie handling for auth tokens                                      |
| [@nestjs/config](https://docs.nestjs.com/techniques/configuration)       | Environment-based configuration management                           |
| [Cloudinary](https://cloudinary.com/)                                    | Cloud image storage and media delivery                               |
| [Resend](https://resend.com/)                                            | Email notifications and transactional messages                       |
| [fast-xml-builder](https://www.npmjs.com/package/fast-xml-builder)       | XML generation for admin order exports                               |
| [Helmet](https://helmetjs.github.io/)                                    | Security headers for the HTTP server                                 |
| [class-validator](https://github.com/typestack/class-validator)          | Request validation and DTO rules                                     |
| [class-transformer](https://github.com/typestack/class-transformer)      | Data transformation and sanitization                                 |
| [@nestjs/throttler](https://github.com/nestjs/throttler)                 | Request rate limiting and API protection                             |
| [Pino](https://github.com/pinojs/pino) (`pino-http`, `pino-nestjs`)      | Structured logging for backend observability                         |

### Tooling & Testing

| Technology                                                                         | Purpose                                   |
| ---------------------------------------------------------------------------------- | ----------------------------------------- |
| [Jest](https://jestjs.io/) + [ts-jest](https://kulshekhar.github.io/ts-jest/)      | Unit testing for the backend              |
| [Supertest](https://github.com/ladjs/supertest)                                    | End-to-end HTTP testing                   |
| [ESLint](https://eslint.org/) + [typescript-eslint](https://typescript-eslint.io/) | Linting for the backend                   |
| [Prettier](https://prettier.io/)                                                   | Consistent code formatting                |
| [Drizzle Kit](https://orm.drizzle.team/kit-docs/overview)                          | Migration generation and database tooling |
| [Docker](https://www.docker.com/)                                                  | Containerized backend setup               |

---

## Screenshots

### Modern UI

The latest version includes a dark, modern UI with better accessibility and improved performance.

<details>
<summary>👤 <strong>User Experience</strong></summary>

- Login & Authentication
- Registration
- Password Recovery
- Categories Page
- Products
- Product Details
- Search Modal
- Cart
- Wishlist
- Checkout & Payment
- Orders
- Profile

</details>

<details>
<summary>🛠️ <strong>Admin Dashboard</strong></summary>

- Product Inventory Management
- Add New Product
- Edit Product Details
- Order Tracking
- Admin Order Details
- XML Export

</details>

<details>
<summary>💡 <strong>Light Theme</strong></summary>

- Profile Light
- Wishlist Light
- Order History Light
- Admin Orders Light
- Admin Product Details Light

</details>

---

### Legacy UI Reference

<details>
<summary>View Legacy UI Screenshots</summary>

- Legacy Login
- Legacy Products
- Legacy Search Filters
- Legacy Cart (Light)
- Legacy Admin Products
- Legacy Admin Orders

</details>

👉 [View All Screenshots in Gallery](https://imgur.com/a/x2solXr)

---

## Setup Instructions

### Prerequisites

- Node.js 22+
- PostgreSQL
- Redis
- A RabbitMQ broker (the Docker Compose setup does not include one — run it locally or use a hosted instance)
- A [Stripe](https://dashboard.stripe.com/register) account (test mode keys are enough for development)
- Cloudinary and Resend credentials

### Backend (Node.js + NestJS)

1. Clone the repository and navigate to the backend folder.
2. Install dependencies:

```bash
npm install
```

3. Configure environment variables in a `.env` file (or use `docker compose` in the `backend/` folder, which also provides PostgreSQL and Redis):

```env
NODE_ENV=development
PORT=3000
SERVER_URL=http://localhost:3000
DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<db_name>
JWT_SECRET=<your_secret_key>
JWT_EXPIRATION_TIME=7d
COOKIE_MAX_AGE_MS=604800000
FRONTEND_URL=http://localhost:5173
REDIS_URL=redis://<host>:6379
RABBITMQ_URL=amqp://<user>:<password>@<host>:5672
SMTP_FROM=no-reply@example.com
RESEND_API_KEY=<your_resend_api_key>
CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
CLOUDINARY_API_KEY=<your_cloudinary_api_key>
CLOUDINARY_API_SECRET=<your_cloudinary_api_secret>
CLOUDINARY_CLOUD_NAME=<your_cloudinary_cloud_name>
STRIPE_SECRET_KEY=<your_stripe_secret_key>
STRIPE_WEBHOOK_SECRET=<your_stripe_webhook_secret>
```

> ⚠️ Never commit your `.env` file or Stripe secret keys. Use `sk_test_...` keys while developing.

4. Apply the database schema:

```bash
npm run db:migrate
```

5. Start the backend:

```bash
npm run start:dev
```

6. For Docker-based setup (PostgreSQL + Redis are included; RabbitMQ is not):

```bash
cd backend
docker compose up --build
```

### Frontend (React + Vite+)

1. Navigate to the frontend folder.
2. Install dependencies:

```bash
npm install
```

3. Configure the API endpoint in a `.env` file:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

4. Start the development server:

```bash
npm run dev
```

5. Open the app in the browser at:

```text
http://localhost:5173
```

The backend exposes its REST API under the `api/v1` prefix.

---

## Available Scripts

### Backend

```bash
npm run build          # Compile the NestJS app
npm run start          # Start the app
npm run start:dev      # Start in watch mode
npm run start:debug    # Start in debug + watch mode
npm run start:prod     # Run the compiled production build
npm run test           # Run unit tests
npm run test:watch     # Run unit tests in watch mode
npm run test:cov       # Run unit tests with coverage
npm run test:debug     # Debug unit tests
npm run test:e2e       # Run end-to-end tests
npm run lint           # Lint and auto-fix
npm run lint:check     # Lint without fixing
npm run format         # Format with Prettier
npm run format:check   # Check formatting
npm run db:generate    # Generate Drizzle migrations
npm run db:migrate     # Apply migrations
npm run db:push        # Push schema directly to the database
npm run db:studio      # Open Drizzle Studio
```

### Frontend

```bash
npm run dev            # Start the Vite+ dev server
npm run build          # Type-check (tsc -b) and build for production
npm run check          # Run Vite+ checks (lint, format, etc.)
npm run check:fix      # Run checks and auto-fix issues
npm run preview        # Preview the production build
```

---

## Testing

The backend uses Jest with ts-jest for unit tests and Supertest for end-to-end API tests.

```bash
npm run test        # unit tests
npm run test:cov    # unit tests with coverage report
npm run test:e2e    # end-to-end tests
```

---

## CI/CD

This project uses GitHub Actions for continuous integration. On every push and pull request, the workflow runs two parallel jobs — **Frontend checks** and **Backend checks** — each performing:

1. Dependency installation with `npm ci`
2. Linting checks (`npm run check` for the frontend via Vite+, `npm run lint:check` for the backend)
3. Formatting validation (`npm run format:check` for the backend)
4. Production build verification (`npm run build` for both)

---

## Demo

🚀 Live Demo: [Electronics Store App](https://electronics-online.netlify.app/)

---

## Author

**Elad Reuveny**  
📧 [eladre123@gmail.com](mailto:eladre123@gmail.com)  
🔗 [LinkedIn](https://www.linkedin.com/in/eladreuveny/)  
🌐 [Portfolio](https://eladtechportfolio.netlify.app/)

© Electronics — All rights reserved.
