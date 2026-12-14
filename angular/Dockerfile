FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine AS runtime

ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    APK_UPSTREAM=ionic-apk:80 \
    GARAGE_UPSTREAM=garage:3902 \
    SPRINGBOOT_UPSTREAM=springboot:8080 \
    QUARKUS_UPSTREAM=quarkus:8080 \
    MICRONAUT_UPSTREAM=micronaut:8080 \
    DJANGO_UPSTREAM=django:8000 \
    FAST_UPSTREAM=fast:8000 \
    ASPNET_UPSTREAM=aspnet:8080 \
    NESTJS_UPSTREAM=nestjs:3000

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/angular/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
