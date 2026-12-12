FROM node:lts-slim AS build

ENV NODE_ENV=production NODE_OPTIONS="--max_old_space_size=2048"

# Prerendered pages show the GitHub edit buttons only if production has the GitHub secrets.
ARG VITE_GITHUB_ENABLED=true
ENV VITE_GITHUB_ENABLED=$VITE_GITHUB_ENABLED

RUN apt-get update && apt-get install -y fontconfig && rm -rf /var/lib/apt/lists/*

WORKDIR /Papermap

COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN npm run build

FROM node:lts-slim AS run

ENV NODE_ENV=production NODE_OPTIONS="--max_old_space_size=2048"

WORKDIR /Papermap

COPY --from=build /Papermap/build ./build
COPY --from=build /Papermap/data ./data
COPY --from=build /Papermap/node_modules ./node_modules
COPY --from=build /Papermap/resources ./resources
COPY --from=build /Papermap/scripts ./scripts
COPY --from=build /Papermap/static ./static
COPY --from=build --chown=node:node /Papermap/tmp ./tmp
COPY --from=build /Papermap/package*.json ./
COPY --from=build /Papermap/server.js ./server.js

ARG GIT_SHA=dev
ENV GIT_SHA=$GIT_SHA

USER node

EXPOSE 3000
CMD [ "node", "server.js" ]
