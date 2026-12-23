<p align="center">
<img src="./.logo/440x196_round.png" alt="potber logo" height="200" />
</p>
<p align="center">
A RESTful API for the German forum <a href="https://forum.mods.de" target="_blank">forum.mods.de</a> built with <a href="https://github.com/nestjs/nest" target="_blank">Nest</a>. The API is a modern JSON API that comes with full OpenAPI documentation and follows REST meticulously. If you're looking for potber-client, you can find it <a href="https://github.com/potber/potber-client" target="_blank">here</a>.
</p>

![Production Builds](https://github.com/potber/potber-api/actions/workflows/production.yml/badge.svg)
![Staging Builds](https://github.com/potber/potber-api/actions/workflows/staging.yml/badge.svg)
![Latest Release](https://img.shields.io/github/v/release/potber/potber-api)
![License](https://img.shields.io/github/license/potber/potber-api)

## How to use the API

You can find the OpenAPI documentation here:

- [Staging environment](https://test-api.potber.de/swagger)
- [Production environment](https://api.potber.de/swagger)

### CORS

Even though the API was built primarily for serving [potber-client](https://github.com/potber/potber-client), it was designed with the ability of serving other use cases in mind. If you need your application's hostname added to the API's allowed origins, feel free to contact me. This is only required for browser-based consumers like websites. If you're building a server or a native application, you can start using `potber-api` right away!

### Authentication & authorization

In contrast to the original forum and its API, almost all potber-api routes require you to be signed in. Since potber-api follows modern standards and patterns, it also makes it much easier to extract a lot of data. Thus, restricting access to forum members was done to decrease the risk of abuse. To find out whether a route requires authentication, check the route description for one of the following tags:

- `🔒 Protected` - You need to be signed in to access this route.
- `🔓 Open Access` - This route can be used without signing in.

To properly create and maintain a session, follow these steps:

1. Send a `POST` request to `/auth/login` including a body that follows the [expected schema](https://api.potber.de/swagger#/Authentication/AuthController_login).
2. In case of a successful login (the response will have HTTP status code `200`), retrieve the entire `access_token` value from the response body and store it (e.g. in a cookie).
3. In all subsequent requests, you need to include the retrieved value as a [Bearer token](https://datatracker.ietf.org/doc/html/rfc6750) in the [Authorization HTTP header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Authorization). Make sure to maintain the following syntax (replace `<access_token>` with the retrieved value): `Authorization: Bearer <access_token>`
4. If you receive HTTP status code `401` you either didn't include the correct header or the token expired. You can simply get a new token by calling `/auth/login` again. If you're unsure, test whether your token is valid by calling `GET /auth/session`.
5. To terminate the session, simply get rid of the token (e.g. by deleting the cookie).

> 💡 Tip: Check the token at [jwt.io](https://jwt.io) to understand what it contains and when it will expire.

## Development

### Prerequisites

- Node.js `v24` (see [`.nvmrc`](./.nvmrc))
- npm

### Installation

```bash
$ git clone https://github.com/potber/potber-api.git
$ cd potber-api
$ npm ci
```

### Setting up the environment

The application expects a couple of environment variables to be set. In a local environment you may provide them by adding an `.env` file into the root folder and copying the following values. Note that `AUTH_JWT_SECRET` must be a string of at least 32 characters; the API refuses to start with a missing or shorter secret. It is used to sign the session JWT, so generate a sufficiently random value (e.g. `openssl rand -hex 32`).

```env
# App
APP_PORT=3000
APP_CLIENT_URL=http://localhost:4200
APP_API_URL=http://localhost:3000

# Swagger
SWAGGER_TEST_THREAD_ID=219289

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:4200

# Authentication
# Minimum 32 characters, e.g. generated via `openssl rand -hex 32`.
AUTH_JWT_SECRET=change-me-to-a-random-string-of-at-least-32-characters

# Optional per-IP login rate limits (sliding window, per process).
# Defaults: 10 attempts per 900000 ms (15 minutes).
AUTH_LOGIN_RATE_LIMIT_WINDOW_MS=900000
AUTH_LOGIN_RATE_LIMIT_MAX=10

# Optional encrypted user-configuration sync (libSQL/Bunny Database)
USER_CONFIG_DATABASE_URL=file:/data/local-user-configuration.db
# Required for remote libSQL databases; omit for a local file URL.
USER_CONFIG_DATABASE_AUTH_TOKEN=***

# Optional per-process request limits for user-configuration sync.
USER_CONFIG_RATE_LIMIT_WINDOW_MS=60000
USER_CONFIG_RATE_LIMIT_READ_MAX=120
USER_CONFIG_RATE_LIMIT_WRITE_MAX=30
USER_CONFIG_RATE_LIMIT_IP_READ_MAX=2400
USER_CONFIG_RATE_LIMIT_IP_WRITE_MAX=600
```

If `USER_CONFIG_DATABASE_URL` is unset, the rest of the API remains available
and `/user-configuration` returns `503`. The database stores only opaque
client-encrypted ciphertext, its AES-GCM initialization vector, and revision
metadata. Encryption keys and plaintext settings must never be sent to the API.
The required table is created idempotently when the application starts.

The Docker image exposes `/data` as a writable location for a local SQLite
database. Mount persistent storage there and run only one API replica when using
a `file:` URL. Use a remote libSQL database for replicated deployments.

The user-configuration routes are rate-limited per authenticated user and source
IP. Limits are enforced per API process; use an ingress or shared limiter as an
additional layer when strict cluster-wide quotas are required.

### Running the app

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

### Test

```bash
# all tests
$ npm run test

# watch mode
$ npm run test:watch

# test coverage
$ npm run test:coverage
```

This software is licensed under the [GNU GPL v3](LICENSE).
