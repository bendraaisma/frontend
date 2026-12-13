# Showcase Frontend

The Showcase frontend is an Angular storefront for browsing products, searching and filtering the catalogue, and managing a cart that persists in the browser. Users can select which supported API supplies the product catalogue.

The Angular application and its local development, testing, and Docker instructions are in [angular/README.md](angular/README.md).

## Local development

The backend APIs require PostgreSQL. To display product images in the Angular app, also run Garage and its image importer; the backend APIs themselves do not depend on Garage. The [Angular README](angular/README.md) includes the Compose command and complete frontend setup.

## Kubernetes deployment

The frontend pipeline deploys to `staging-showcase` automatically on the default branch and offers `production_manual` for a manual deployment to `showcase`. The infrastructure deployment must be available in each namespace first. The frontend is exposed through the public ingress at <https://staging-showcase.draaisma.tech> and <https://showcase.draaisma.tech>. Its Nginx proxy sends API requests to the backend ClusterIP Services, image requests to Garage's web Service on port `3902`, and APK downloads to the mobile `ionic-apk` Service. See the [Ionic README](../mobile/ionic/README.md#kubernetes-deployment) for debug APK deployment and limitations.
