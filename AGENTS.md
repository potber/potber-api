# AGENTS.md

Guidance for AI agents working in **potber-api** — a modern JSON REST API for the German forum [forum.mods.de](https://forum.mods.de), built with NestJS 11. The API acts as a typed JSON facade over the legacy forum, which only exposes HTML/XML endpoints.

## Commands

| Task | Command |
|------|---------|
| Install | `npm ci` |
| Dev server (watch) | `npm run start:dev` |
| Build | `npm run build` |
| Type check | `npm run types` (`tsc --noEmit`) |
| Lint (autofix) | `npm run lint` |
| Lint (check, as CI) | `npm run lint:check` |
| Format | `npm run format` |
| Test | `npm test` |
| Test (watch) | `npm run test:watch` |
| Coverage | `npm run test:coverage` |
| Duplication gate | `npm run duplication` (jscpd, threshold in `.jscpd.json`) |
| Dead-code gate | `npm run dead-code` (knip, config in `knip.json`) |

Node `v24` is required (see `.nvmrc`). CI (`.github/workflows/pull-request.yml`) runs **types**, **lint**, **test-coverage**, and a **quality** job (**lint:check** + **duplication** + **dead-code**) on every PR — run them locally before pushing. A Husky pre-commit hook runs `lint-staged` (eslint + prettier on staged files), `types`, and `dead-code` automatically.

**Structural gates:** cyclomatic **complexity** is capped at 10 via the ESLint `complexity` rule (four legacy hotspots are grandfathered with inline `eslint-disable-next-line complexity` comments — do not add new ones); **duplication** must stay under 2%; **dead code / unused exports** must be zero. Delete dead code rather than leaving it.

## Architecture

The codebase is organized as **vertical domain slices** under `src/`. Each domain is self-contained and follows the same internal layout:

```
src/<domain>/
  <domain>.module.ts        # NestJS module wiring
  controllers/              # thin HTTP controllers (routing, Swagger, guards, validation)
  services/                 # business logic; talks to the upstream forum
  resources/                # response DTOs (*.resource.ts), decorated for Swagger
  config/                   # exceptions, constants
```

Domains: `auth`, `boards`, `board-categories`, `bookmarks`, `posts`, `threads`, `private-messages`, `users`, `user-configuration`.

Shared infrastructure: `http` (outgoing requests to the forum), `xml-api` (`xml-js.service` parses forum XML), `encoding` (ISO-8859-15 ↔ UTF-8), `log`, `monitoring` (Prometheus), `config`, `validation`, `utility`.

Request flow: **controller → service → `HttpService` → forum (HTML/XML) → `XmlJsService` parse → `*.resource.ts` DTO → JSON response.**

## Conventions

- **File naming is load-bearing** and uniform: `*.controller.ts`, `*.service.ts`, `*.resource.ts`, `*.config.ts`, `*.guard.ts`, `*.strategy.ts`, `*.query.ts`. Match the pattern of the domain you edit.
- Keep files small and single-responsibility (codebase average ~58 lines). Put new logic in the owning domain, not in `utility/`.
- Controllers stay thin: routing, `@ApiOperation`/`@ApiOkResponse` Swagger decorators, `@UseGuards(JwtAuthGuard)`, `@UsePipes(validationPipe)`. Business logic lives in services.
- Response shapes are **classes in `resources/`** decorated with `@ApiProperty` — this is also the OpenAPI source of truth. Add/maintain Swagger decorators when changing response shapes.
- Most routes are **protected** (`JwtAuthGuard`); document access with `🔒 Protected` / `🔓 Open Access` in the `@ApiOperation` description, matching existing routes.
- Validate all inbound data with `class-validator` DTOs through the shared `validationPipe` (`src/validation/validation.pipe.ts`).

## Gotchas

- **The forum is an HTML/XML source, not a JSON API.** Services fetch raw forum responses via `HttpService` and parse them with `XmlJsService`. Upstream markup is brittle — prefer adding an MSW fixture + test over trusting the shape blindly.
- **Encoding:** forum responses are ISO-8859-15. Use `HttpService` with `decode: true` (or `EncodingService`) rather than assuming UTF-8.
- **TypeScript `strict` is not fully on.** `noImplicitAny` is enabled, but `strictNullChecks` is still `false` in `tsconfig.json`. Do not rely on the compiler to catch null/undefined — guard explicitly. Avoid explicit `any` (`no-explicit-any` warns; keep usage near zero).
- **`user-configuration`** is optional: if `USER_CONFIG_DATABASE_URL` is unset, those routes return `503` and the rest of the API still works. It stores only opaque client-encrypted ciphertext — never send plaintext or keys to the API. Routes are rate-limited per user and per IP.
- No database migrations — `user-configuration` uses libSQL and creates its table idempotently on startup.

## Testing

- Jest + SWC. Tests live next to source as `*.spec.ts`; the harness is in `test/`.
- Upstream forum calls are mocked with **MSW** (`test/msw/handlers/...`) using recorded HTML/XML fixtures. Tests boot real NestJS modules via `Test.createTestingModule` — prefer this integration style over hand-stubbing collaborators.
- When adding behavior that hits the forum, add/extend an MSW handler fixture rather than mocking the service.

## Environment

Local dev needs a `.env` (see the Development section of `README.md` for the full list). Minimum: `APP_PORT`, `APP_CLIENT_URL`, `APP_API_URL`, `CORS_ALLOWED_ORIGINS`, `AUTH_JWT_SECRET`.
