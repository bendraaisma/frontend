# Showcase — Product Demo

A single-page product catalogue built with **Angular 22**. Choose a backend API from the header selector, browse its product catalogue, filter by category, search by title, and manage a shopping cart that persists across page reloads. The app supports Spring Boot, Quarkus, Micronaut, Django, FastAPI, ASP.NET Core, and NestJS.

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
- [Kubernetes deployment](#kubernetes-deployment)
- [Environment Configuration](#environment-configuration)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  App shell (header backend picker + router outlet)   │   │
│  │  ProductAssistantComponent (floating chat widget)    │   │
│  │                                                      │   │
│  │  ┌──────────────────────┐  ┌───────────────────────┐ │   │
│  │  │  ProductListComponent│  │   CartComponent       │ │   │
│  │  │  (route: '/')        │  │   (modal drawer)      │ │   │
│  │  │                      │  │                       │ │   │
│  │  │  ┌────────────────┐  │  │  CartService          │ │   │
│  │  │  │ProductCardComp.│  │  │  (signals + lStorage) │ │   |
│  │  │  └────────────────┘  │  └───────────────────────┘ │   │
│  │  │                      │                            │   │
│  │  │  ProductService      │                            │   │
│  │  │  (backend + request  │                            │   │
│  │  │   status signals)    │                            │   │
│  │  └──────────────────────┘                            │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
          │ GET /api/{springboot|quarkus|micronaut|django|fast|aspnet|nestjs}/products
          ▼
  Angular dev proxy / nginx
      ┌───┴───────────────┬──────────────────┬──────────────────┬───────────────┬────────────────┬─────────────┐
      ▼                   ▼                  ▼                  ▼               ▼                ▼             ▼
 Spring Boot API       Quarkus API       Micronaut API       Django API       FastAPI        ASP.NET Core    NestJS
 localhost:8080        localhost:8081    localhost:8082      localhost:8083   localhost:8084 localhost:8085  localhost:8086
```

The header backend selector chooses which API supplies the catalogue and Product Assistant.
Spring Boot currently provides the Groq integration and product search tool; backends without a
working AI status endpoint appear offline. Conversations remain visible when switching backends,
and product links return to the backend that produced each result. A pending message is canceled
when the selected backend changes. In Docker Compose, Nginx routes requests to the matching backend
service on the shared network.

## Features

- Browse products with images, prices, ratings, and review counts.
- Switch between the Spring Boot, Quarkus, Micronaut, Django, FastAPI, ASP.NET Core, and NestJS APIs, refresh the catalogue, and see the selected backend's loading, result, or error status.
- Search by product title and filter by one or more categories.
- Open product details at `/products/:id`, using the selected backend's catalog.
- Show product descriptions in up to three lines, with an option to expand or collapse them.
- Add products to a cart, adjust quantities, and see line and cart totals.
- Ask the Product Assistant questions about the selected backend's catalog; Spring Boot currently supports AI and displays matching catalog products in chat.
- Remove a cart item and undo the most recent removal.
- Persist cart contents and catalogue filters in `localStorage` across page reloads.
- Explore each backend's OpenAPI document and send requests through the same-origin API Explorer.

### API Explorer

Open `/api-explorer/` from the Showcase header or directly at
`http://localhost:4200/api-explorer/`. Select a running backend to load its OpenAPI document;
Swagger UI's **Try it out** routes requests to that backend through the existing API proxy.
The development server expects the backend host ports listed below, while the production Nginx
uses the configured upstream service addresses. If a backend is unavailable, the explorer shows
an error without preventing selection of another backend. Spring Boot's AI endpoints appear
only in its document.

### Key design decisions

| Concern              | Approach                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **State management** | Angular Signals — no NgRx, no BehaviourSubject boilerplate                                                                                       |
| **Data fetching**    | `ProductService` uses Angular signals for the selected backend, product list, loading state, and request errors; refreshes cancel stale requests |
| **Persistence**      | `CartService` and `ProductListComponent` both use `effect()` to write to `localStorage` whenever state changes, and read it back on construction |
| **Routing**          | Catalog (`''`) and product detail (`'products/:id'`) routes; nginx uses `try_files` so deep links work after a page reload                           |
| **Styling**          | Global CSS custom properties (`--ee-*`) carry the Showcase brand tokens; each component uses `:host` scoped overrides                       |

---

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   └── services/
│   │       ├── ai-assistant-service.ts  # Backend-aware status and chat
│   │       ├── cart-service.ts          # Cart state (signals + localStorage)
│   │       └── product-service.ts       # Backend selection and product fetching
│   ├── features/
│   │   ├── product-assistant-component/ # Floating product discovery assistant
│   │   ├── product-detail-component/    # Catalog-backed product details
│   │   └── product-list-component/      # Main catalogue page
│   ├── models/
│   │   ├── product.model.ts
│   │   └── cart-item.model.ts
│   ├── shared/
│   │   └── ui/
│   │       ├── cart-component/          # Modal cart drawer
│   │       └── product-card-component/  # Individual product card
│   ├── app.ts                           # Root component
│   ├── app.routes.ts
│   └── app.config.ts
├── environments/
│   ├── environment.ts                   # Backend-specific API paths
│   └── environment.development.ts       # Same-origin API URLs for development
proxy.conf.json                          # Dev-server proxies to APIs, images, and APK
Dockerfile                               # Multi-stage production image
nginx.conf                               # SPA routing and reverse proxy
.dockerignore
```

---

## Tech Stack

| Layer            | Technology                                       |
| ---------------- | ------------------------------------------------ |
| Framework        | Angular 22.3 (standalone components)             |
| Language         | TypeScript 6.0                                   |
| Styling          | CSS custom properties, Google Fonts (Inter)      |
| HTTP             | Angular `HttpClient` with backend-aware requests |
| State            | Angular Signals (`signal`, `computed`, `effect`) |
| Testing          | Vitest via `@angular/build:unit-test`            |
| Serving (prod)   | nginx Alpine                                     |
| Containerisation | Docker (multi-stage build)                       |

---

## Running Locally (development)

**Prerequisites:** Node.js 24, npm 11, and at least one backend API running. The selector defaults to Spring Boot, but you can choose any running API: Spring Boot (`http://localhost:8080`), Quarkus (`http://localhost:8081`), Micronaut (`http://localhost:8082`), Django (`http://localhost:8083`), FastAPI (`http://localhost:8084`), ASP.NET Core (`http://localhost:8085`), or NestJS (`http://localhost:8086`). These are the Compose host ports expected by the development proxy; standalone services can use different ports and require their proxy targets to be updated. Compose backends use PostgreSQL; Django and FastAPI also support SQLite standalone. Garage and its image importer are needed to display product images in Angular.

From the Showcase repository root, start all seven APIs, PostgreSQL, Garage, and the image importer to make every selector option and product image available:

```bash
docker compose -f infrastructure/development/docker/docker-compose.yml up --build postgres garage garage-import springboot quarkus micronaut django fast aspnet nestjs
```

```bash
cd frontend/angular

# Install dependencies
npm ci

# Start the dev server with hot-reload at http://localhost:4200
npm start
```

The Angular dev server proxies `/api/springboot/**`, `/api/quarkus/**`, `/api/micronaut/**`, `/api/django/**`, `/api/fast/**`, `/api/aspnet/**`, and `/api/nestjs/**` to their corresponding APIs, rewriting each path to the matching backend's `/api/**` endpoint. It also proxies `/image/**` to Garage and `/download/**` to the Ionic APK service on `localhost:8087`. Start `ionic-apk` separately in Compose if the download is needed during development. API and image requests stay same-origin; `imageBaseUrl` resolves relative image paths under `/image/`.
The `/api-explorer-spec/` proxy routes retrieve the corresponding backend's OpenAPI document.

---

## Running Tests

```bash
# Run all unit tests once (Vitest)
npm test

# Generate coverage reports
npm run test:coverage

# Generate coverage and the JUnit report used by GitLab
npm run test:coverage -- --configuration=ci
```

Coverage includes TypeScript source files, including untested files, but excludes
specs and HTML templates. Output is written to `coverage/angular/`: open
`index.html` for the HTML report, or use `lcov.info` and
`cobertura-coverage.xml` for SonarQube and GitLab respectively. The CI test job
publishes these reports and the line coverage percentage.
The CI configuration also writes `test-results/junit.xml` for GitLab's Tests tab.

The unit tests cover:

- `CartService` — adding and changing quantities, remove/undo, totals, and localStorage persistence
- `ProductService` — backend selection, refresh requests, and visible API errors
- `AiAssistantService` and `ProductAssistantComponent` — backend-aware availability, chat, and product suggestions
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

The Dockerfile builds the production Angular bundle with Node.js 24, then copies it into an Nginx Alpine image. Nginx renders `nginx.conf` at startup so it can resolve upstreams at request time instead of failing when a service name is unavailable during startup.

The storefront links to `/download/showcase-debug.apk`, proxied to the `ionic-apk` service. This is a debug APK, not a production release; see the [Ionic README](../../mobile/ionic/README.md#docker-debug-apk-download) for build and signing limitations.

## Kubernetes deployment

On the default branch, Auto DevOps deploys the frontend automatically to the `staging-showcase` namespace. The `production_manual` job is a manual deployment to the `showcase` namespace. The frontend is exposed at <https://staging-showcase.draaisma.tech> and <https://showcase.draaisma.tech>. Auto DevOps sets the Helm Service and probe ports to `80`, matching the Nginx listener. `.gitlab/auto-deploy-values.yaml` selects the `public` ingress class and the `netbrasoft-com-br` cert-manager ClusterIssuer for TLS.

The infrastructure pipeline must deploy PostgreSQL and Garage in the target namespace before the frontend. Auto DevOps supplies environment-specific API and Garage upstreams through the `K8S_SECRET_*_UPSTREAM` variables. Nginx routes API requests to the backend ClusterIP Services and `/image/` requests to `showcase-garage.<namespace>.svc.cluster.local:3902`. The infrastructure pipeline creates and populates the `showcase-images` bucket.

The APK download additionally requires the mobile pipeline's `ionic-apk` Service on port `80` in the frontend namespace. The frontend pipeline sets `K8S_SECRET_APK_UPSTREAM` to the Service's fully qualified Kubernetes DNS name for each environment. Nginx's runtime resolver does not apply Kubernetes DNS search domains, so a short service name is insufficient here. The Docker default `ionic-apk:80` remains suitable for Compose. The download returns an error when the Service is unavailable.

The cart and catalogue filters are browser-only state persisted in `localStorage`; they are not sent to or stored by the backend.

---

## Environment Configuration

The frontend requests products from `/api/springboot/products`, `/api/quarkus/products`, `/api/micronaut/products`, `/api/django/products`, `/api/fast/products`, `/api/aspnet/products`, or `/api/nestjs/products`, depending on the selected backend. The environment files also configure AI base URLs as `/api/{backend}/ai`, with `/status` and `/chat` appended by the assistant service. In development, `proxy.conf.json` forwards these paths to `localhost:8080` through `localhost:8086`. In Compose, Nginx forwards them to the `springboot`, `quarkus`, `micronaut`, `django`, `fast`, `aspnet`, and `nestjs` services.

| File                 | Used when                |
| -------------------- | ------------------------ |
| `src/environments/environment.ts` | Production build |
| `src/environments/environment.development.ts` | Development build |
| `proxy.conf.json` | `ng serve` proxy to the local backend |
| `nginx.conf` | Docker serving and proxying |

Both Angular environment files define `imageBaseUrl` as the same-origin path `/image/`. In development, the Angular dev-server proxy forwards that path to Garage. In Compose, Nginx uses the `garage` and backend service names. In Kubernetes, Auto DevOps injects Garage and API service addresses from the environment-specific `K8S_SECRET_*_UPSTREAM` variables in `.gitlab-ci.yml`; the Garage web Service is `showcase-garage` and uses port `3902`. Update these values if service names, namespaces, or ports change. Nginx requests the `showcase-images` Garage bucket, which the infrastructure pipeline creates and populates from `infrastructure/development/docker/data`.
