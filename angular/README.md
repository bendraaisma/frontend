# Equal Experts — Product Demo

A single-page product catalogue built with **Angular 22**. Browse products from the Spring Boot API, filter by category, search by title, and manage a shopping cart that persists across page reloads.

---

## Table of Contents

- [Architecture](#architecture)
- [Features](#features)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Running Locally (development)](#running-locally-development)
- [Running Tests](#running-tests)
- [Building for Production](#building-for-production)
- [Docker](#docker)
- [Environment Configuration](#environment-configuration)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  AppComponent  (app shell — navbar + router outlet)  │   │
│  │                                                      │   │
│  │  ┌──────────────────────┐  ┌───────────────────────┐ │   │
│  │  │  ProductListComponent│  │   CartComponent       │ │   │
│  │  │  (route: '/')        │  │   (fixed overlay)     │ │   │
│  │  │                      │  │                       │ │   │
│  │  │  ┌────────────────┐  │  │  CartService          │ │   │
│  │  │  │ProductCardComp.│  │  │  (signals + lStorage) │ │   |
│  │  │  └────────────────┘  │  └───────────────────────┘ │   │
│  │  │                      │                            │   │
│  │  │  ProductService      │                            │   │
│  │  │  (HTTP + shareReplay)│                            │   │
│  │  └──────────────────────┘                            │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
          │ GET /api/products
          ▼
  Angular dev proxy / nginx
          │
          ▼
  Spring Boot API (localhost:8080)
```

The diagram shows local development. In Docker Compose, Nginx forwards API requests to the `springboot` service on the shared Compose network.

## Features

- Browse products with images, prices, ratings, and review counts.
- Search by product title and filter by one or more categories.
- Expand or collapse long product descriptions.
- Add products to a cart, adjust quantities, and see line and cart totals.
- Remove a cart item and undo the most recent removal.
- Persist cart contents and catalogue filters in `localStorage` across page reloads.

### Key design decisions

| Concern              | Approach                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **State management** | Angular Signals — no NgRx, no BehaviourSubject boilerplate                                                                                       |
| **Data fetching**    | `ProductService.products$` — a single `HttpClient.get` piped through `shareReplay(1)` so all subscribers share one request                       |
| **Persistence**      | `CartService` and `ProductListComponent` both use `effect()` to write to `localStorage` whenever state changes, and read it back on construction |
| **Routing**          | Single route (`''` → `ProductListComponent`); nginx is configured with `try_files` so deep links work after a page reload                        |
| **Styling**          | Global CSS custom properties (`--ee-*`) carry the Equal Experts brand tokens; each component uses `:host` scoped overrides                       |

---

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   └── services/
│   │       ├── cart-service.ts          # Cart state (signals + localStorage)
│   │       └── product-service.ts       # HTTP product fetch (shareReplay)
│   ├── features/
│   │   └── product-list-component/      # Main catalogue page
│   ├── models/
│   │   ├── product.model.ts
│   │   └── cart-item.model.ts
│   ├── shared/
│   │   └── ui/
│   │       ├── cart-component/          # Fixed cart overlay
│   │       └── product-card-component/  # Individual product card
│   ├── app.ts                           # Root component
│   ├── app.routes.ts
│   └── app.config.ts
├── environments/
│   ├── environment.ts                   # API URL (/api/products)
│   └── environment.development.ts       # Same-origin API URL for development
├── proxy.conf.json                      # Dev-server proxy to Spring Boot
├── Dockerfile                           # Multi-stage production image
├── nginx.conf                           # SPA routing and API reverse proxy
└── .dockerignore
```

---

## Tech Stack

| Layer            | Technology                                       |
| ---------------- | ------------------------------------------------ |
| Framework        | Angular 22.3 (standalone components)             |
| Language         | TypeScript 6.0                                   |
| Styling          | CSS custom properties, Google Fonts (Inter)      |
| HTTP             | Angular `HttpClient` with RxJS `shareReplay`     |
| State            | Angular Signals (`signal`, `computed`, `effect`) |
| Testing          | Vitest via `@angular/build:unit-test`            |
| Serving (prod)   | nginx Alpine                                     |
| Containerisation | Docker (multi-stage build)                       |

---

## Running Locally (development)

**Prerequisites:** Node.js 24, npm 11, and the Spring Boot API running at `http://localhost:8080`.

```bash
# Install dependencies
npm ci

# Start the dev server with hot-reload at http://localhost:4200
npm start
```

The Angular dev server proxies `/api/**` to `http://localhost:8080`, so browser requests stay same-origin.

---

## Running Tests

```bash
# Run all unit tests (Vitest)
npm test

# Run once (without watch mode)
npm test -- --watch=false
```

The suite currently has 110 tests across 6 spec files, covering:

- `CartService` — adding and changing quantities, remove/undo, totals, and localStorage persistence
- `ProductService` — API requests, error fallback, and shared response caching
- `ProductListComponent` — loading state, search/category filtering, and filter persistence
- `ProductCardComponent` — product rendering, ratings, add-to-cart, and expandable descriptions
- `CartComponent` — visibility, quantity controls, totals, and remove/undo interactions
- `AppComponent` — application shell

---

## Building for Production

```bash
npm run build
```

Output is written to `dist/angular/browser/`. Production builds use content-hashed asset filenames.

---

## Docker

The Angular container is part of the Showcase Compose stack. To run it with the API and Garage image service, start the full stack from the Showcase repository root:

```bash
docker compose -f infrastructure/development/docker/docker-compose.yml up --build
```

The app is available at **http://localhost:4200**. Set `ANGULAR_PORT` to change the host port. The full-stack setup also starts Garage and imports the product image files. See the [Showcase README](../../README.md) for all service URLs and image-host troubleshooting. Stop the stack with:

```bash
docker compose -f infrastructure/development/docker/docker-compose.yml down
```

The Dockerfile builds the production Angular bundle with Node.js 24, then copies it into an Nginx Alpine image. Nginx serves the Angular app with client-side route fallback and proxies `/api/**` to the `springboot` service over the Compose network.

The cart and catalogue filters are browser-only state persisted in `localStorage`; they are not sent to or stored by the backend.

---

## Environment Configuration

The frontend requests products from `/api/products` in both environments. In development, `proxy.conf.json` forwards requests to `http://localhost:8080`. In the Compose deployment, Nginx forwards them to `http://springboot:8080`.

| File                 | Used when                |
| -------------------- | ------------------------ |
| `src/environments/environment.ts` | Production build |
| `src/environments/environment.development.ts` | Development build |
| `proxy.conf.json` | `ng serve` proxy to the local backend |
| `nginx.conf` | Docker serving and proxying |

The Spring Boot API must be reachable at `localhost:8080` when running the Angular dev server. In Docker Compose, the frontend and backend share a network and use the `springboot` service name.
