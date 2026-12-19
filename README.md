# Showcase Frontend

The Showcase frontend is an Angular storefront for browsing products, searching and filtering the catalogue, and managing a cart that persists in the browser. Users can select which supported API supplies the product catalogue and ask the Product Assistant; Spring Boot currently provides the AI integration.

The Angular application and its local development, testing, and Docker instructions are in [angular/README.md](angular/README.md).

## Local development

The Compose backend services require PostgreSQL. Django and FastAPI also support SQLite when run standalone. To display product images in the Angular app, also run Garage and its image importer; the backend APIs themselves do not depend on Garage. The [Angular README](angular/README.md) includes the Compose command and complete frontend setup.

## CI registry

Kaniko pushes images and cache layers to `gitlab-registry.gitlab.svc.cluster.local:5000` by default. Override `PUSH_REGISTRY` with another HTTP registry address if needed. The runner must resolve and reach this Service, and it must use the same registry and storage as `CI_REGISTRY` because scans and deployments still pull via the public address.

The internal connection uses unencrypted HTTP, exposing registry traffic and authentication tokens to the cluster network; use a trusted network or configure TLS and remove `--insecure-registry`. The runner must also reach the registry's authentication endpoint. Verify that upload and storage redirects do not send large uploads through the public proxy; GitLab's registry chart supports `registry.relativeurls` for relative upload URLs.

## Kubernetes deployment

The frontend pipeline deploys to `staging-showcase` automatically on the default branch and offers `production_manual` for a manual deployment to `showcase`. The infrastructure deployment must be available in each namespace first. The frontend is exposed through the public ingress at <https://staging-showcase.draaisma.tech> and <https://showcase.draaisma.tech>. Its Nginx proxy sends API requests to the backend ClusterIP Services, image requests to Garage's web Service on port `3902`, and APK downloads to the mobile `ionic-apk` Service. See the [Ionic README](../mobile/ionic/README.md#kubernetes-deployment) for debug APK deployment and limitations.

## SonarQube analysis

The test job publishes a JUnit report for the pipeline's Tests tab, the line coverage percentage, a Cobertura report for merge request annotations, and the HTML and LCOV reports as artifacts. The pipeline analyzes Angular as `${CI_PROJECT_PATH_SLUG}-angular` on the default branch when Angular or the CI configuration changes. The SonarQube job downloads the test job's LCOV report and imports it into the analysis. Analysis is non-blocking and does not wait for the quality gate. Community Build does not analyze other branches or merge requests.

Configure `SONAR_HOST_URL` and a masked, protected `SONAR_TOKEN` in GitLab CI/CD variables, available to the default branch. The token must have permission to analyze the project and, if it does not already exist, to create it. The runner must reach SonarQube and the npm registry.

## Snyk monitoring

The default-branch pipeline monitors Angular's production dependencies as
`${CI_PROJECT_PATH_SLUG}-angular`, matching SonarQube, when
Angular or the CI configuration changes. The job is non-blocking; inspect job warnings for
failures. Configure a masked, protected `SNYK_TOKEN` GitLab CI/CD variable and optionally
`SNYK_CFG_ORG` to select the Snyk organization. The runner needs access to Snyk and npm.
The named scan can create a new project rather than rename an existing CLI project.
