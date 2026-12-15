# Image for the client, in two stages. Build: docker build -t study-tracker-nginx ./client

# Stage 1 ("build"): Node turns the React source into plain HTML, CSS and JavaScript
FROM node:26.15.0-alpine3.25 AS build
WORKDIR /app

# Dependency files first, so the install is reused while they do not change.
# All dependencies are needed here: Vite is a dev dependency.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: only nginx, the built files and nginx.conf. Node, node_modules and the
# source code stay in stage 1 and are not part of the final image.
FROM nginx:1.30.9-alpine3.24

# Replaces the default site of the nginx image
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
# The nginx image already starts nginx, so no CMD is needed
