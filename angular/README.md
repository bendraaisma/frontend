# Equal Experts — Product Demo

A single-page product catalogue built with **Angular 21** as part of the Equal Experts front-end take-home exercise. Users can browse products, filter by category, search by title, and manage a persistent shopping cart.

---

## Table of Contents

- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Running Locally (development)](#running-locally-development)
- [Running Tests](#running-tests)
- [Building for Production](#building-for-production)
- [Docker](#docker)
  - [Build and run with Docker Compose](#build-and-run-with-docker-compose)
  - [Build and run with Docker directly](#build-and-run-with-docker-directly)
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
│   ├── environment.ts                   # Production API URL
│   └── environment.development.ts
Dockerfile
docker-compose.yml
nginx.conf                               # SPA-friendly nginx config
```

---

## Tech Stack

| Layer            | Technology                                       |
| ---------------- | ------------------------------------------------ |
| Framework        | Angular 21.2 (standalone components)             |
| Language         | TypeScript 5.9                                   |
| Styling          | CSS custom properties, Google Fonts (Inter)      |
| HTTP             | Angular `HttpClient` with RxJS `shareReplay`     |
| State            | Angular Signals (`signal`, `computed`, `effect`) |
| Testing          | Vitest via `@angular/build:unit-test`            |
| Serving (prod)   | nginx 1.27 (Alpine)                              |
| Containerisation | Docker (multi-stage build)                       |

---

## Running Locally (development)

**Prerequisites:** Node.js 22+, npm 10+, and the Spring Boot API running at `http://localhost:8080`.

```bash
# Install dependencies
npm install

# Start the dev server with hot-reload at http://localhost:4200
npm start
```

The Angular dev server proxies `/api/**` to `http://localhost:8080`, so browser requests stay same-origin.

---

## Running Tests

```bash
# Run all unit tests (Vitest)
npm test

# Run in watch mode
npx ng test --watch
```

The suite covers 98 tests across 6 spec files:

- `CartService` — add, increment, decrement, remove, total, localStorage
- `ProductService` — HTTP GET, error fallback, shareReplay cache
- `ProductListComponent` — loading state, search/category filtering, persistence
- `ProductCardComponent` — rendering, rating stars, addToCart, show more/less toggle
- `CartComponent` — visibility toggle, line total, delegation, DOM rendering
- `AppComponent` — shell structure

---

## Building for Production

```bash
npm run build
```

Output is written to `dist/product-demo/browser/`. All JS and CSS filenames include content hashes for long-term caching.

---

## Docker

### Build and run with Docker Compose

This is the recommended way to run the production build locally.

```bash
# Build the image and start the container
docker compose up --build

# Run in the background
docker compose up --build -d

# Stop and remove the container
docker compose down
```

The app is available at **http://localhost:4200**.
The Spring Boot API must be running on the Docker host at port 8080; nginx proxies `/api/**` requests to it.

### Build and run with Docker directly

```bash
# Build the image
docker build -t product-demo .

# Run the container
docker run --add-host host.docker.internal:host-gateway -p 4200:80 product-demo
```

### How the Docker build works

The `Dockerfile` uses a **two-stage build** to keep the final image small:

1. **Stage 1 (`builder`)** — Node.js 22 Alpine image. Installs npm dependencies and runs `ng build` to produce optimised static assets.
2. **Stage 2 (`runtime`)** — nginx 1.27 Alpine image. Copies only the compiled `browser/` folder from the builder. Final image is typically **~50 MB**.

`nginx.conf` configures:

- `try_files $uri $uri/ /index.html` — routes all unknown paths to `index.html` so Angular's client-side router handles navigation
- Aggressive caching (`Cache-Control: public, immutable`) for hashed asset filenames
- gzip compression for JS, CSS, and SVG

---

## Environment Configuration

The frontend requests products from the same-origin path `/api/products`. The dev-server proxy is configured in `proxy.conf.json`; the production nginx proxy targets `http://host.docker.internal:8080`.

| File                 | Used when                |
| -------------------- | ------------------------ |
| `proxy.conf.json`    | `ng serve` (development) |
| `nginx.conf`         | Docker / production      |

The backend must be reachable at `localhost:8080` from the dev server or Docker host.

## Docker

From the Showcase repository root, build and start the frontend with the existing backend stack:

```bash
docker compose -f infrastructure/development/docker/docker-compose.yml up --build
```

The Angular app is available at `http://localhost:4200`. Nginx serves the production build and proxies `/api/**` to the `springboot` service on the Compose network.
