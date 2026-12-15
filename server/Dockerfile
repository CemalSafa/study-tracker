# Image for the Express API. Build: docker build -t study-tracker-api ./server

# Pinned version: the image is built the same way today and next month
FROM node:26.15.0-alpine3.25

WORKDIR /app

# Express runs in production mode; npm ci below skips dev dependencies
ENV NODE_ENV=production

# Dependency files first: Docker reuses this layer (and the installed packages)
# as long as they do not change, so changing the code does not reinstall everything
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Then the source code (.dockerignore keeps node_modules and .env out)
COPY . .

# The official image has a user "node" without admin rights: the API runs as that user
USER node

# Documentation only: the API listens on 3000 inside the container (nothing is published here)
EXPOSE 3000

# No --env-file: Compose passes the variables, so the image needs no .env file
CMD ["node", "server.js"]
