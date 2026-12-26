# Pinned by digest for reproducible builds. Dependabot keeps it up to date.
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS base
WORKDIR /usr/src/app
COPY package.json package-lock.json ./

FROM base AS build
RUN npm ci --ignore-scripts
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM base AS production-dependencies
# Scripts are skipped because `prepare` runs husky, which is a dev dependency.
RUN npm ci --omit=dev --ignore-scripts

FROM base AS runtime
ENV NODE_ENV=production
ENV NODE_OPTIONS="--enable-source-maps"
COPY --from=production-dependencies /usr/src/app/node_modules ./node_modules
COPY --from=build /usr/src/app/dist ./dist

# Local SQLite databases can be mounted below this writable directory.
RUN mkdir -p /data && chown 1000:1000 /data

# Run as non-root
USER 1000

CMD ["node", "dist/main"]
