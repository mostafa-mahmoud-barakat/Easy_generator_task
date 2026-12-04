# AI usage

This file records the AI-assisted work for the API, the React client, and the final delivery review. Cursor Grok 4.7 wrote the implementation. The sections below keep that generated work separate from the constraints that were chosen and from commands that were actually run.

## What was implemented with AI

Cursor Grok 4.7 inspected the existing NestJS starter, Prisma schema, `prisma.config.ts`, `.env`, `.gitignore`, and installed package versions, then implemented only the backend foundation:

- `PrismaModule` and `PrismaService`, extending the generated `PrismaClient`, connecting on init and disconnecting on shutdown.
- Global `ConfigModule` with a Joi environment schema.
- Bootstrap changes: `/api` prefix, global `ValidationPipe`, shutdown hooks, and startup errors that do not print connection strings.
- Removal of the Hello World controller, service, unit test, and e2e test.
- Unit tests for Prisma lifecycle (mocked client) and environment validation.
- `.env.example`, gitignore updates, and a setup README.
- `tsconfig.build.json` was changed so the Nest build still emits `dist/main.js` while leaving `prisma.config.ts` in place for the Prisma CLI.

The existing Prisma schema, `prisma.config.ts`, `.env`, `package.json`, and `package-lock.json` were not changed in this phase. No database records were written or deleted.

## Prompt and approach

The working prompt was the backend-foundation specification in this chat. It named the required modules, the variables to validate, the bootstrap settings, the verification commands, and the exclusions (no health route, signup, signin, JWT guard, frontend, or extra infrastructure).

The useful approach was to read the installed Nest, Config, and Prisma versions before coding. In particular, `@nestjs/config` 12.1.1 accepts a Standard Schema, and the installed Joi 18.3.2 implements that interface, so the Joi object is passed as `validationSchema`. Nest's Joi defaults already use `abortEarly: false` and `allowUnknown: true`, and Nest redacts values quoted in schema errors.

## Decisions and trade-offs

- `PrismaModule` is not global. Feature modules must import it. Nest reuses one module instance, so those imports still share one `PrismaClient`.
- The service calls `$connect()` and `$disconnect()` only. It does not log the connection string or enable Prisma query logs.
- `JWT_SECRET` must be at least 32 characters. `JWT_EXPIRES_IN` is a positive integer number of seconds. `DATABASE_URL` must use `mongodb` or `mongodb+srv` and include a database name in the path. `FRONTEND_URL` is checked with the URL parser so `http://localhost:5173` is accepted; Joi's default URI rule rejects `localhost` when TLD checks are on.
- Validation messages name the variable and the rule. Unit tests use a fake database password and a short JWT secret and assert that neither appears in the thrown message.
- Startup error text replaces URL-shaped substrings with `[redacted-url]` before logging.
- Hello World was removed and no replacement route was added. This phase forbids a health endpoint, so `/` and `/api` both respond 404 until a later phase.
- Helmet, throttler, Swagger, argon2, and JWT are installed and were left unwired. Wiring them would start the auth phase.

## Swagger 12 and NestJS 11

`@nestjs/swagger` 11.4.8 is installed. Its peer dependency is `@nestjs/common` and `@nestjs/core` `^11.0.1`, which matches NestJS 11.2.12. Swagger 12 was not installed in this phase. The assessment notes that Swagger 12 previously conflicted with NestJS 11; this session did not re-run that install, and no Swagger upgrade was applied.

## MongoDB connection troubleshooting

An earlier `npx prisma db push` reached database `easygenerator` on the configured Atlas host and failed with MongoDB Atlas SCRAM `bad auth : authentication failed` (code 8000, `AtlasError`).

The connection string still contained the angle brackets from Atlas's `<password>` placeholder, so those characters were sent as part of the password. Removing the brackets did not make authentication succeed. Atlas still rejected that username and password. The log line `Prisma config detected, skipping environment variable loading` was not the cause: `prisma.config.ts` loads `.env` through `dotenv/config`, and the host and database name had already been parsed.

Credentials were replaced afterward, outside this implementation. This phase did not run `db push` again. `npx prisma validate` succeeded, and application startup connected with `$connect()` only.

## Verification

Commands run from `backend` on Node.js 22.23.5:

| Command | Result |
| --- | --- |
| `npx prisma validate` | Passed. Schema at `prisma/schema.prisma` is valid. |
| `npm run build` | Passed. Output entry is `dist/main.js`. |
| `npm run lint` | Passed with no errors or warnings. |
| `npm test -- --runInBand` | Passed. 2 suites, 18 tests. |
| `npm audit --omit=dev` | Exited 1. 4 high findings. See below. |

Startup against the existing database:

- `node dist/main.js` logged `Connected to MongoDB` and `Application listening on port 3000 with global prefix /api`.
- `GET /` and `GET /api` both returned 404.
- Creating the app, calling `listen`, then `app.close()` logged `Connected to MongoDB` and `Disconnected from MongoDB`.
- No Prisma write or delete was run.

The first attempt to start `dist/main.js` failed with `MODULE_NOT_FOUND` because compiling `prisma.config.ts` had changed the emit path to `dist/src/main.js`. That build configuration was corrected and the start above was repeated.

`npm audit --omit=dev` reported 4 high vulnerabilities:

| Package | Installed | Severity | Advisory | Runtime? |
| --- | --- | --- | --- | --- |
| `deepmerge-ts` | 7.1.5 | high | [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx), stack exhaustion on recursive object graphs, range `<8.0.0` | No. `devOptional` in the lockfile, via Prisma config. |
| `effect` | 3.21.0 | high | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), ReDoS in `Schema.TemplateLiteral`, range `<=3.22.0` | No. `devOptional`, via Prisma config. |
| `@prisma/config` | 6.19.3 | high | Depends on the two packages above | No. Prisma CLI config loader, not the Nest request path. |
| `prisma` | 6.19.3 | high | Depends on `@prisma/config` | No. Direct devDependency and optional peer of `@prisma/client`. The running API uses `@prisma/client` and the query engine. |

`npm audit` suggested `prisma@7.10.1`, a major upgrade. It was not applied.

## Limitations

- There are no HTTP routes yet. The global prefix cannot be seen in a response body.
- `npm run test:e2e` has no specs. The starter e2e test was removed because it expected Hello World and would open a real database connection.
- `DB_NAME` remains in `.env` and is not part of the validated set. Prisma reads the database name from `DATABASE_URL`.
- Reserved characters in a MongoDB username or password must be percent-encoded in `DATABASE_URL`.
- The Prisma CLI vulnerabilities above remain until a deliberate Prisma upgrade.

## Phase 2: authentication

Cursor Grok 4.7 read the foundation modules, Prisma user model, and installed `argon2` and `@nestjs/jwt` packages, then added registration, sign-in, and the protected current-user route. The prompt was the phase 2 specification: explicit UsersModule, signup and signin contracts, a Bearer JWT guard without new infrastructure, mocked HTTP tests, and no health route, refresh tokens, or dependency upgrades.

### Decisions

- `UsersModule` imports `PrismaModule` and exports `UsersService`. Profile reads use a Prisma `select` of `id`, `name`, and `email`. `passwordHash` is selected only in the email lookup used to check a password.
- Signup normalizes email with trim and lowercase, trims the name, and does not trim or rewrite the password. Limits are email 254, name 3–100, password 8–128. The special-character rule uses a Unicode letter class and rejects whitespace as the special character. Sign-in repeats email normalization and only requires a non-empty password up to 128 characters.
- Passwords are hashed with Argon2id at the OWASP parameters of 19 MiB, 2 iterations, and parallelism 1. Unknown emails are checked against a fixed Argon2id hash with those same parameters, then still rejected. Both failures return 401 with `Invalid email or password`.
- Duplicate email relies on the existing unique index. Prisma `P2002`, including a concurrent second insert, becomes HTTP 409. Other database failures become a generic 500. The client does not receive the Prisma error.
- JWTs are HS256. `JWT_EXPIRES_IN` is the numeric lifetime in seconds. The only identity claim is `sub`, the MongoDB user id. Verification allows only HS256, requires `sub` to be a 24-character hex ObjectId, and rejects missing, malformed, expired, and invalid tokens with 401. `GET /api/auth/me` loads that id and returns 401 if the user record is gone.
- `@nestjs/jwt` 12 and `@nestjs/config` 12 are ESM. Jest on Node 22 cannot load them with `require`, so the test configs transpile those two packages to CommonJS. The running API still uses the published packages. `tsconfig.build.json` sets `incremental` to false because Nest deletes `dist` before each build, and an incremental compile then skipped emitting `dist/main.js`.

### Corrections

- A first version named both the password-hash module and the stored hash `passwordHash`, which shadowed the hash call. The locals were renamed before the passing test run.
- An end-to-end file tried a dynamic `import()` after setting env vars. Jest rejected that without experimental VM modules. A `setupFiles` script now sets the test environment before `AppModule` loads, and Prisma is replaced with an in-memory delegate.
- `AuthenticatedIdentity` had to be a type-only import so `emitDecoratorMetadata` could compile the current-user parameter.
- The first startup attempt failed because `dist/main.js` was missing after an incremental build. Disabling incremental emit for the Nest build fixed it. A second `npm run build` left `dist/main.js` in place.

### Verification

Commands run from `backend`:

| Command | Result |
| --- | --- |
| `npx prisma validate` | Passed. Schema unchanged and valid. |
| `npm run build` | Passed. `dist/main.js` exists after a repeated build. |
| `npm run lint` | Passed with no errors or warnings. |
| `npm test -- --runInBand` | Passed. 6 suites, 42 tests. |
| `npm run test:e2e` | Passed. 1 suite, 8 tests. The database is mocked. |

Startup of `node dist/main.js` logged `Connected to MongoDB` and mapped `POST /api/auth/signup`, `POST /api/auth/signin`, and `GET /api/auth/me`. Against that process, without creating a user: `GET /api/auth/me` returned 401, invalid signup returned 400, and sign-in for an unused email returned 401. No user document was inserted or deleted.

### Limitations

- Signup returns 409 for an existing email, so registration can reveal that an address is taken. Sign-in does not.
- HTTP tests do not use MongoDB. A real-database integration test was left for the quality-assurance phase, along with Helmet, rate limiting, and Swagger.
- Refresh tokens, email verification, password reset, and roles are not implemented.
- There is still no health endpoint.

## Phase 3: security, documentation, and verification

Cursor Grok 4.7 inspected the finished auth modules, then added Helmet, CORS, rate limits, development-only Swagger, a 16 KB JSON limit, and a real-database test harness. The prompt was the phase 3 specification. No health route, Redis, refresh tokens, or dependency upgrades were added. The Prisma schema and the three auth contracts stayed in place.

### Decisions

- Helmet keeps its default headers on API routes. `Content-Security-Policy` and `Cross-Origin-Embedder-Policy` are disabled only for `/api/docs` and paths under it, so Swagger UI’s scripts load. `/api/docs-json` and every auth route keep the content security policy.
- CORS allows the exact `FRONTEND_URL` string. Methods are GET, HEAD, POST, and OPTIONS. Request headers include `Content-Type`, `Authorization`, and `Accept`. Credentials stay off because authentication is a bearer token, not a cookie. Another browser origin does not get `Access-Control-Allow-Origin`. `trust proxy` is false.
- The throttler window is 60 seconds. Signup allows 5 requests, sign-in 10, and `GET /api/auth/me` 60. Signup and sign-in are tighter because they can run Argon2id. The tracker is the socket address, not `X-Forwarded-For`. Counters are in memory in this process. `DISABLE_THROTTLE=true` skips limiting only when `NODE_ENV` is `test`, so the existing HTTP tests stay deterministic without raising the production limits.
- JSON bodies are limited to 16 KB. A larger body returns 413 with the same `statusCode` / `message` / `error` shape as the other errors. Password length is still capped at 128 characters after a body is accepted.
- Swagger from `@nestjs/swagger` 11 is mounted at `/api/docs` only when `NODE_ENV` is `development`. The document describes the three routes, both request DTOs, the user and sign-in response DTOs, validation rules, status codes, and bearer auth. Examples are `ada@example.com`, `Ada Lovelace`, `Password1!`, id `507f1f77bcf86cd799439011`, and the placeholder token `example.not.a-real-token`.
- Nest’s built-in HTTP exceptions already return 400, 401, 409, and a generic 500 without stack traces. `ThrottlerException` is a string exception, so the default filter omitted `error`. A small filter adds `{ statusCode: 429, message: "Too many requests", error: "Too Many Requests" }` and does not log the request.
- Database catch blocks log a Prisma code such as `P2010`, or `unknown`, and not the driver message. Passwords, hashes, tokens, authorization headers, and connection strings are not logged.
- The bearer scheme comparison is case-insensitive. Verification is still HS256 only, and `sub` must be a MongoDB ObjectId.
- Integration tests live in `test/auth.integration-spec.ts`, separate from the mocked `test/auth.e2e-spec.ts`. They run only after `TEST_DATABASE_URL` passes a name check: the database must be `easygenerator_test` and must not be the development database. Error text from that check does not include the URL. Cleanup is `deleteMany` for the one email created by that run.

### Corrections

- A static CORS origin always sent `Access-Control-Allow-Origin: <FRONTEND_URL>`, including to other origins. Browsers would still ignore it, but the allow function now sets that header only for a missing origin or the configured origin.
- The first 429 assertion expected an `error` field that `ThrottlerException` does not produce. The filter above supplies it.
- `npm audit` JSON redirected through PowerShell was UTF-16 and could not be parsed. The reports were captured with `cmd` redirection and then deleted. They were not committed.

### Verification

Commands run from `backend`:

| Command | Result |
| --- | --- |
| `npx prisma validate` | Passed. Schema unchanged. |
| `npm run build` | Passed. `dist/main.js` was started afterward. |
| `npm run lint` | Passed with no errors or warnings. |
| `npm test -- --runInBand` | Passed. 9 suites, 52 tests. |
| `npm run test:e2e` | Passed. 2 suites, 14 tests. Prisma is mocked. |
| `npm run test:integration` | Skipped. 1 test. `TEST_DATABASE_URL` is not set, so no database was contacted. |

`node dist/main.js` logged `Connected to MongoDB` and mapped `POST /api/auth/signup`, `POST /api/auth/signin`, and `GET /api/auth/me`. Against that process: `GET /api/docs` returned 200 HTML, and the Swagger CSS and JavaScript files returned 200. `GET /api/docs-json` returned the three paths, statuses 201/200/400/401/409/429/500 as applicable, and bearer security. `GET /api/auth/me` returned 401 with `Content-Security-Policy` present. `/api/docs` did not send that policy. An invalid signup returned 400. A body with a 20,000 character password returned 413. A preflight from `http://localhost:5173` returned 204 and allowed `Authorization`. A request from `https://evil.example` did not receive an allow-origin header. No user was created. The process was then stopped. It did not log `Disconnected from MongoDB` on that stop.

### Dependency review

`npm audit --omit=dev` reports 4 high vulnerabilities and no other severities. `npm audit` reports those 4 high plus 19 moderate. `npm audit fix --force` was not run. Prisma and NestJS were not upgraded.

The four high findings are one chain:

| Package | Version | Advisory | Lockfile flag |
| --- | --- | --- | --- |
| `deepmerge-ts` | 7.1.5 | GHSA-ggr8-5vv4-36mx, stack exhaustion while merging recursive objects | `devOptional` |
| `effect` | 3.21.0 | GHSA-7589-6fvf-x4pw, regular-expression denial of service in `Schema.TemplateLiteral` | `devOptional` |
| `@prisma/config` | 6.19.3 | Depends on the two packages above | `devOptional` |
| `prisma` | 6.19.3 | Depends on `@prisma/config` | `devOptional` |

`prisma` is a devDependency. `@prisma/client` 6.19.3 is a production dependency and lists `prisma` as an optional peer. Its lockfile entry does not depend on `@prisma/config`. The generated client runtime does not contain `deepmerge-ts`. The only `@prisma/config` text in that bundle is an embedded package manifest. Audit still reports the chain with `--omit=dev` because the optional peer is installed in this workspace. The suggested fix is `prisma@7.10.1`, a major upgrade, including for every 6.x release in the affected range. No compatible 6.x fix was offered, so the finding is unresolved.

Practical exposure: API requests use `@prisma/client`, not the Prisma CLI config loader. The vulnerable packages are on disk here because the CLI is installed, and they would ship in a deploy that copies all of `node_modules`. A production install that omits dev dependencies does not install `devOptional` packages. Running the Prisma CLI against untrusted config is the realistic way to reach the merge and schema code. That is not treated as harmless only because the lockfile says `devOptional`.

The 19 moderate findings are in the Jest toolchain (`glob`, `minimatch`, `babel-plugin-istanbul`, and packages that depend on them) and in `@nestjs/cli` through `glob`. They are development tools. The direct fix offered for `@nestjs/cli` is 12.0.15, a major upgrade. They are not in the `--omit=dev` report. They were left in place.

### Limitations

- Rate-limit counters are per process and disappear on restart. More than one instance multiplies the effective limit.
- Signup still returns 409 for an existing email, so registration can reveal that an address is taken. Sign-in does not.
- Real MongoDB integration was not executed. The harness is in place and refuses any database whose name is not `easygenerator_test` or whose name matches the development database.
- The Prisma CLI advisories above remain until a deliberate Prisma 7 upgrade.
- Refresh tokens, email verification, password reset, roles, and a health endpoint are not implemented.

## Final verification

Cursor Grok 4.7 rechecked the integration harness and the dependency audit. No endpoints, schema changes, or dependency upgrades were made.

### Database target

`TEST_DATABASE_URL` is not set in the environment or in `.env`. The configured development database name is `easygenerator`. `assertSafeTestDatabase` accepts a URL only when its database name is exactly `easygenerator_test` and that name is not the development database name. `test/set-integration-env.ts` leaves `RUN_DB_INTEGRATION` false when the test URL is missing, and it does not keep the development URL as `DATABASE_URL` for the test process. The integration spec is skipped in that case, and its `beforeAll` throws if the active database name is not `easygenerator_test`.

`npx prisma db push` was not run. The development database was not synchronized and no records were deleted. Because the isolated URL is absent, the `users` collection and unique email index were not created in `easygenerator_test` by this check.

### Commands

| Command | Result |
| --- | --- |
| `npm run build` | Passed |
| `npm run lint` | Passed with no errors or warnings |
| `npm test -- --runInBand` | Passed. 9 suites, 52 tests |
| `npm run test:e2e` | Passed. 2 suites, 14 tests. Prisma is mocked |
| `npm run test:integration` | Skipped. 1 test. No MongoDB connection |

Real signup, sign-in, duplicate-email handling, password hashing, and authenticated retrieval were not executed. No integration-test records existed to clean up.

### Shutdown

A short-lived process called `app.listen(0)` and then `app.close()` against the development database. The log contained `Connected to MongoDB` and, after `close()`, `Disconnected from MongoDB`. The process then printed `APP_CLOSE_RETURNED`. This did not push a schema, insert a user, or delete a record. An external stop of a running process still does not emit the disconnect log.

### Dependencies

`npm audit --omit=dev` again reports 4 high findings, all fixed only by `prisma@7.10.1`, a major change. `npm audit` reports those 4 plus 19 moderate findings. `npm audit fix --dry-run` without `--force` would change `babel-plugin-istanbul` from 8.0.0 to 8.0.2 and would still leave the Prisma, Jest, `glob`, and `minimatch` advisories in place. The Jest range is `>=30.5.0`, so a current 30.x update does not leave the vulnerable range. `glob` and `minimatch` are cleared by the audit only through `@nestjs/cli@12.0.15`, a major change. No compatible non-breaking fix clears the reported vulnerabilities. Nothing was upgraded. `npm audit fix --force` was not run.

### Remaining limitations

- MongoDB integration remains pending until `TEST_DATABASE_URL` names `easygenerator_test` and that name is not the development database.
- In-memory rate limits are still per process.
- Signup can still reveal that an email is registered.
- The Prisma CLI and development-tool advisories above remain.
- Refresh tokens, email verification, password reset, roles, and a health endpoint are not implemented. The frontend foundation was added in the next phase.

## Phase 4: Frontend foundation

Cursor Grok 4.7 added the React client in `frontend`. The NestJS API was not changed. Signup and sign-in screens are not designed yet. The three routes only render a heading so routing and providers can be exercised.

### Dependencies

Installed on Node.js 22.23.5 with `npm install`. No `--force` and no `--legacy-peer-deps`.

| Package | Installed |
| --- | --- |
| react, react-dom | 19.3.1 |
| typescript | 7.0.2 |
| vite | 8.4.1 |
| @vitejs/plugin-react | 6.3.1 |
| tailwindcss, @tailwindcss/vite | 4.3.5 |
| axios | 1.22.0 |
| @tanstack/react-query | 5.108.4 |
| react-router | 8.5.3 |
| react-hook-form | 7.92.0 |
| zod | 4.6.7 |
| @hookform/resolvers | 7.0.10 |
| lucide-react | 1.87.0 |
| vitest | 5.1.2 |
| jsdom | 31.0.1 |
| @testing-library/react | 16.3.3 |
| @testing-library/dom | 10.4.2 |
| @testing-library/jest-dom | 8.0.0 |
| oxlint | 1.96.0 |

React Router 8.5.3 requires React 19.2.7 or newer, which 19.3.1 satisfies. Vitest 5.1.2 accepts Vite 8. Tailwind 4.3.5 is wired through `@tailwindcss/vite` and `@import "tailwindcss"` in `src/index.css`. There is no `tailwind.config.js`. Oxlint stayed the linter. ESLint was not added. React Hook Form, Zod, its resolver, and Lucide React are installed for the next UI phase and are not imported by the route shells, so unused locals stay clean.

TypeScript 7 removed `baseUrl`. The `@/` alias is `paths` in `tsconfig.app.json` (`@/*` → `./src/*`), the same alias in `vite.config.ts`, and Vitest uses that Vite config. The Vite scaffold did not turn `strict` on. `strict` is set in `tsconfig.app.json`. `verbatimModuleSyntax` and `erasableSyntaxOnly` from the scaffold remain.

### Architecture

Data flow is component → custom hook → TanStack Query → service → Axios → NestJS.

- `src/api/client.ts` creates one Axios instance. `VITE_API_BASE_URL` is required and trailing slashes are removed. Timeout is 15 seconds. `Authorization: Bearer` is set only when the request sets `attachAuth` and a token is in memory. Sign-up and sign-in do not set `attachAuth`, so a failed sign-in does not clear an existing session.
- `src/api/errors.ts` turns Axios failures into `ApiError`. A response `message` may be a string or a string array. Missing responses become network errors, including timeouts. Statuses 400, 401, 409, 429, and 500 have fallback text. Nothing logs credentials or tokens.
- `src/features/auth/auth.service.ts` posts `/auth/signup` and `/auth/signin` and returns the response body.
- `src/features/user/user.service.ts` gets `/auth/me` with `attachAuth` and the query `AbortSignal`.
- Contracts in `src/api/contracts.ts` match the API: sign-up returns `{id,name,email}`; sign-in returns `{accessToken, user}`; current user returns `{id,name,email}`.
- `src/app/query-client.ts` uses one client. Mutations do not retry. Queries retry once only for network failures and HTTP 500 and above. HTTP 400–499, including 401, are not retried. `staleTime` is 60 seconds. Window-focus and reconnect refetch are off.
- Query keys live in `src/api/query-keys.ts`. Private data sits under `['private']`. Current user is `['private','current-user']`.
- `AuthSessionProvider` keeps the access token in module memory and mirrors “signed in” in React state. The profile stays in the Query cache. Logout cancels and removes every `['private']` query. A protected request that returns 401 calls the same clear path. `useSignIn` writes the current-user cache only if the in-memory token is still the token from that response. `useCurrentUser` runs only while a session exists and throws a silent `CancelledError` if the token changed before the response is stored, so a late reply cannot restore a signed-out cache.
- `useSignUp` and `useSignIn` are mutations. `useCurrentUser` is the query. `useAuth` exposes the session flag, the cached user, loading and error from that query, and `signOut`. Services do not navigate.
- Router paths are `/signup`, `/signin`, and `/application` through `createBrowserRouter` from `react-router`.

### Session trade-off

The JWT is not written to `localStorage` or any other browser store. A full reload drops the token, and the user signs in again. Refresh tokens were not added and the API was not changed.

### Corrections

- The first service test imported `./client.ts` from the feature folder. Imports now use `@/`.
- `baseUrl` was removed after `tsc` reported TS5102.
- Route shells are inline elements, and `useAuthSession` lives in its own module, so Oxlint’s component-export check stays quiet.
- `CancelledError` comes from `@tanstack/query-core`. It is not exported by `@tanstack/react-query`.

### Commands

Run from `frontend`:

| Command | Result |
| --- | --- |
| `npm run build` | Passed. `tsc -b` and Vite 8.4.1 production build |
| `npm run lint` | Passed. Oxlint reported no errors or warnings |
| `npm test` | Passed. Vitest 5.1.2, 4 files, 15 tests. HTTP is mocked |
| `npm audit` | 0 vulnerabilities |
| `npm audit --omit=dev` | 0 vulnerabilities |

The Vite dev server that was already running on http://localhost:5173/ restarted after the config and `.env` changes. `GET /signup`, `/signin`, and `/application` each returned the application shell with HTTP 200. Vite compiled the local source modules for that shell without a transform error. An interactive browser pass of the rendered headings was not completed in this phase.

`frontend/.env` is ignored. `frontend/.env.example` is not. It contains only `VITE_API_BASE_URL=http://localhost:3000/api`.

### Limitations

- The three routes are headings, not the final forms or application page.
- React Hook Form, Zod, and Lucide React are unused until that UI is built.
- Reloading the page clears the in-memory token.
- There are no refresh tokens.
- Frontend tests never call the running API or MongoDB.
- Backend MongoDB integration is still pending `TEST_DATABASE_URL`.

## Phase 5: Authentication UI

Cursor Grok 4.7 built the signup, sign-in, and application screens on the existing hooks and services. The NestJS API was not changed. No dependencies were upgraded. `@testing-library/user-event` 14.6.1 was added so the component tests can type and tab through the forms. It matches the installed Testing Library DOM 10.

### UI

The screens use Tailwind 4 utility classes: a stone background, a teal accent, and a two-column layout from the `lg` breakpoint. Narrower widths use a single column. The copy describes a learning workspace and states that this is an independent assessment project, not an official product. Shared controls are `Button`, `Input`, `FormField`, `PasswordInput`, `FormError`, `AuthLayout`, and `LoadingIndicator`. They are used by the auth screens and the application page.

### Forms

Signup and sign-in use React Hook Form with `@hookform/resolvers/zod`. Zod trims and lowercases email, then checks that it is an email of at most 254 characters. Name is trimmed and must be 3–100 characters. Signup password is not trimmed. It must be 8–128 characters and match the API pattern: one Unicode letter, one digit, and one character that is neither a letter, a digit, nor whitespace. Sign-in only requires a non-empty password of at most 128 characters. The signup screen shows a live checklist for those four password rules. Uppercase and lowercase are not required separately.

A successful signup redirects to `/signin` with a status message and does not sign the person in. A successful sign-in replaces the history entry with `/application`. Duplicate email, invalid credentials, rate limiting, network failure, and other server failures use short messages. Raw Axios errors are not rendered.

### Routing and session

Guest routes send an existing session to `/application`. The protected route sends a missing session to `/signin`. `/` chooses between those two. Unknown paths show a short fallback. The application page does not show `Welcome to the application.` until `GET /auth/me` succeeds for the current token. Sign out clears the in-memory token, cancels and removes the private query cache, and replaces the history entry with `/signin`.

A sign-in response is applied only if it is still the latest attempt. Sign-out increments that attempt, so a response that arrives after sign-out cannot restore the session. Auth mutations use `gcTime: 0`, and the forms call `reset()` after the request settles, so the password and access token are not kept in the mutation cache. The session token remains in memory until sign-out, expiry, or a full reload. A 401 from a request that attached the bearer token still clears the session. A failed sign-in does not.

### Corrections

Oxlint warned about `watch()` from React Hook Form and about setting state synchronously inside the verification effect. The password checklist now updates from the field change event, and the verification hook sets its checking state from the retry action. Field focus uses a visible `focus-visible` outline so an invalid red border is not the only focus cue.

### Commands

Run from `frontend` after the UI work:

| Command | Result |
| --- | --- |
| `npm run build` | Passed. `tsc -b` and Vite 8.4.1 production build. Vite noted that the main chunk is larger than 500 kB |
| `npm run lint` | Passed. Oxlint reported no errors or warnings |
| `npm test` | Passed. Vitest 5.1.2, 8 files, 45 tests. HTTP is mocked |
| `npm audit` | 0 vulnerabilities |
| `npm audit --omit=dev` | 0 vulnerabilities |

The earlier 15 tests still pass. The new tests cover the forms, password rules, redirects, the welcome text, logout cache cleanup, and a mocked 401 from `GET /auth/me`.

### Browser pass

The running Vite server at http://localhost:5173/ was inspected in the browser. At a 1024px-wide layout the signup and sign-in screens use the teal split panel and the form card fits without horizontal scrolling. At 390px the panel is hidden and the form is a single column, also without horizontal scrolling. Empty signup shows the email, name, and password messages and moves focus to the email field. A password of `Pass word1` marks the letter, number, and length rules met and the special-character rule unmet. A valid signup submission, with the API not running, shows “Unable to reach the server. Check your connection and try again.” The password visibility control reveals the value and exposes a Hide password button. Empty sign-in shows the email and password messages and does not show the signup checklist. `/application` while signed out lands on sign-in. `/missing` shows “Page not found”. This pass did not create an account or sign in against MongoDB. Keyboard tab order is covered by the Testing Library test; the browser Tab key from the automation tool did not move focus, so that specific key was not rechecked visually. The compiled `focus-visible` outline rule is present.

### Limitations

- Reloading the page clears the in-memory token. There is no refresh token.
- The application page is the welcome line, the signed-in name and email, and sign-out. It is not a course dashboard.
- Password reset, email verification, social sign-in, and roles are not implemented.
- Frontend tests mock HTTP. They do not prove the live API or MongoDB path.
- Backend MongoDB integration is still pending `TEST_DATABASE_URL`.
- The production bundle is one chunk above Vite’s 500 kB notice. It builds successfully. Phase 6 splits the routes and records the measured sizes.

## Phase 6: delivery review

Cursor Grok 4.7 reviewed the finished API and client, split the client routes, added the CI workflow and root README, and ran the checks below. No new product behavior was added. NestJS, Prisma, and the other dependencies were not upgraded.

### Requirements

The implementation matches the assessment list: React with TypeScript, NestJS with MongoDB, signup email validation, a name of at least 3 characters, a password of at least 8 characters with a letter, a number, and a special character, sign-in with email and password, `GET /api/auth/me`, the heading `Welcome to the application.`, sign-out, `README.md`, and this `AI.md`. No missing requirement was found in this review.

### Bundle

Before route splitting, the Vite production build emitted one JavaScript chunk, `dist/assets/index--vaSxI1N.js`, at 547.35 kB (173.03 kB gzip) and warned that it was over 500 kB. The main contributors in the unminified module report were React DOM, React Router, React Hook Form, and Zod.

The routes are now loaded with `React.lazy` and `Suspense`. The loading fallback is the existing `Loading` screen. No dependency was added for the analysis, and `chunkSizeWarningLimit` was not raised. The temporary analyzer script was deleted.

The production build after the split, Vite 8.4.1, did not warn:

| File | Size | Gzip |
| --- | --- | --- |
| `dist/assets/index-CRPlXD5R.js` | 410.00 kB | 131.83 kB |
| `dist/assets/auth.service-C_b8Koit.js` | 124.46 kB | 38.42 kB |
| `dist/assets/application-page-CwuqV0vb.js` | 10.72 kB | 3.95 kB |
| `dist/assets/sign-up-page-C5fWbpeA.js` | 2.74 kB | 1.27 kB |
| `dist/assets/sign-in-page-B7dOutKR.js` | 2.16 kB | 1.14 kB |
| `dist/assets/button-DUUY-yGL.js` | 0.78 kB | 0.45 kB |
| `dist/assets/index-Da-ZEgrh.css` | 16.11 kB | 4.17 kB |

The initial chunk stays near 410 kB because React DOM and React Router load with the shell. The shared auth chunk holds React Hook Form and Zod and loads with the form routes.

### CI and documentation

`.github/workflows/ci.yml` runs on push and pull request. Separate jobs use Node.js 22, `npm ci`, and the lockfiles for the npm cache. The API job generates the Prisma client, then builds, lints, and runs the unit tests and mocked HTTP tests. Its environment uses `mongodb://127.0.0.1:27017/easygenerator_ci` and a placeholder JWT secret. It does not run `npm run test:integration` and it does not deploy. The client job builds, lints, and tests with `VITE_API_BASE_URL=http://localhost:3000/api`.

This workflow file has not been executed on GitHub. A local pass does not mean the GitHub job has passed.

The root `README.md` was added in this phase. An Atlas hostname that had been written into this file was replaced with “the configured Atlas host”. The local `.env` files were not edited.

### Commands

Run on 4 December 2026, Node.js 22.23.5.

Backend, from `backend`:

| Command | Result |
| --- | --- |
| `npm run build` | Passed |
| `npm run lint` | Passed |
| `npm test -- --runInBand` | 9 suites, 52 tests passed. No database |
| `npm run test:e2e` | 2 suites, 14 tests passed. Prisma is mocked |
| `npm run test:integration` | 1 suite skipped, 1 test skipped. `TEST_DATABASE_URL` is unset |
| `npm audit` | 23 findings: 19 moderate, 4 high |
| `npm audit --omit=dev` | 4 high |

Frontend, from `frontend`:

| Command | Result |
| --- | --- |
| `npm run build` | Passed. Sizes in the table above. No 500 kB warning |
| `npm run lint` | Passed. Oxlint reported no errors or warnings |
| `npm test` | 8 files, 45 tests passed. HTTP is mocked |
| `npm audit` | 0 vulnerabilities |
| `npm audit --omit=dev` | 0 vulnerabilities |

The four high findings are `deepmerge-ts` before 8.0.0 (GHSA-ggr8-5vv4-36mx) and `effect` through 3.22.0 (GHSA-7589-6fvf-x4pw), both reached through `@prisma/config` and the Prisma 6.19.3 CLI. `npm audit` says the fix is `prisma@7.10.1`, a major upgrade, so it was not applied. `@prisma/client` 6.19.3 does not depend on `@prisma/config`. The 19 moderate findings are in Jest, `glob`, `minimatch`, and `@nestjs/cli`. The suggested `@nestjs/cli` fix is 12.0.15, also a major upgrade, and it was not applied. `npm audit fix --force` was not run.

### Live API and browser

`TEST_DATABASE_URL` was unset. The development database name in `DATABASE_URL` is `easygenerator`. The integration suite was not pointed at that database.

The built API was started with `npm run start:prod`. It logged `Connected to MongoDB` and listened on port 3000. One fictional account was created on that development database and then deleted by that email only.

| Check | Result |
| --- | --- |
| Signup | 201, body keys `id`, `name`, `email`. No password hash |
| Same email again | 409, `Email is already registered` |
| Wrong password | 401, `Invalid email or password` |
| Sign-in | 200, body keys `accessToken` and `user`. User keys `id`, `name`, `email` |
| `GET /api/auth/me` with the token | 200, same id |
| `GET /api/auth/me` without a token | 401, `Authentication required` |
| Cleanup | 1 matching user before delete, 1 deleted, 0 remaining for that email |

The browser then opened the Vite server that was already running at http://localhost:5173/. Signing in with that account showed the heading `Welcome to the application.` and the account name and email. Sign out landed on `/signin`. Opening `/application` after that stayed on `/signin`, and the page text did not include the welcome heading. This is separate from the mocked Vitest and Jest runs.

### Repository check

Nothing in the repository is committed. `git check-ignore` ignores `backend/.env` and `frontend/.env`. Both `.env.example` files and both `package-lock.json` files are not ignored. `node_modules` and `dist` are ignored. No PDF, email export, coverage report, or temporary analyzer script is in the set of files Git would add. The eligible files were scanned for the Atlas username, password fragment, and cluster host. The only hit was the host previously written in this file, and that sentence was rewritten before this scan was repeated.

No commit or push was made.

### Limitations

- Reloading the page still clears the in-memory token.
- Real MongoDB integration stays skipped until `TEST_DATABASE_URL` names an isolated `easygenerator_test` database.
- The Prisma CLI and Jest/`@nestjs/cli` advisories remain.
- The GitHub workflow has not been run on GitHub.
- The initial client chunk is still about 410 kB.

