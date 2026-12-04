# Easygenerator assessment API

NestJS backend for the Easygenerator full-stack assessment. It registers users, signs them in, and exposes the authenticated profile.

## Prerequisites

- Node.js 22
- A MongoDB database, including MongoDB Atlas
- The database name must be the path of `DATABASE_URL` (this project uses `easygenerator`)

## Setup

```bash
cd backend
npm install
```

Windows:

```bash
copy .env.example .env
```

macOS or Linux:

```bash
cp .env.example .env
```

Fill in `.env` with real values. Do not commit `.env`.

`DATABASE_URL` must use the `mongodb` or `mongodb+srv` protocol and include a database name. Remove the angle brackets from the Atlas connection-string template. Percent-encode any reserved characters in the username or password.

`JWT_SECRET` must be at least 32 characters. `JWT_EXPIRES_IN` is a positive integer number of seconds.

```bash
npx prisma validate
npx prisma generate
npx prisma db push
```

`prisma db push` creates collections and indexes from `prisma/schema.prisma`. It does not seed data.

## Run

```bash
npm run start:dev
```

The API listens on `PORT` (default `3000` in `.env.example`) with the global prefix `/api`.

In development, interactive docs are at [http://localhost:3000/api/docs](http://localhost:3000/api/docs). Swagger is not mounted when `NODE_ENV` is `test` or `production`.

## API

| Method | Path | Auth | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | No | 201 `{ id, name, email }` |
| POST | `/api/auth/signin` | No | 200 `{ accessToken, user: { id, name, email } }` |
| GET | `/api/auth/me` | Bearer JWT | 200 `{ id, name, email }` |
| POST | `/api/auth/logout` | Bearer JWT | 204. Clears the stored token id |

Signup validation, after trim:

- `email` is a valid address, stored in lowercase, maximum 254 characters.
- `name` is 3 to 100 characters.
- `password` is 8 to 128 characters and contains a letter, a number, and a special character. Whitespace does not count as that special character. The password is not trimmed.

Sign-in uses the same email normalization. Its password only has to be 1 to 128 characters. Unknown emails and wrong passwords both return 401 with the same body. Duplicate signup returns 409.

Passwords are stored as Argon2id hashes (19 MiB, 2 iterations, parallelism 1). The JWT is HS256, expires after `JWT_EXPIRES_IN` seconds, and its `sub` claim is the MongoDB user id. The `Authorization` scheme is `Bearer`, compared without case sensitivity. The token must use HS256 and the subject must be a 24-character hex ObjectId.

Error bodies use `statusCode`, `message`, and `error`:

| Status | When | `message` |
| --- | --- | --- |
| 400 | Validation failed | Array of validation messages |
| 401 | Bad credentials | `Invalid email or password` |
| 401 | Missing or rejected token, or the user no longer exists | `Authentication required` |
| 409 | Email already registered | `Email is already registered` |
| 413 | JSON body larger than 16 KB | `Request body is too large` |
| 429 | Rate limit exceeded | `Too many requests` |
| 500 | Unexpected failure | `Internal server error`, or `Unable to create the account` / `Unable to complete the request` for a database failure |

Responses do not include stack traces, database errors, password hashes, or secrets.

```bash
curl -s -X POST http://localhost:3000/api/auth/signup ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"ada@example.com\",\"name\":\"Ada Lovelace\",\"password\":\"Password1!\"}"
```

That request creates a user in the database named by `DATABASE_URL`.

## Security

Helmet’s default headers stay on API routes, including `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: no-referrer`. `Content-Security-Policy` and `Cross-Origin-Embedder-Policy` are turned off only for `/api/docs` and its assets, so Swagger UI can run. Other Helmet headers stay on those paths.

CORS allows exactly `FRONTEND_URL`. Methods are `GET`, `HEAD`, `POST`, and `OPTIONS`. Allowed request headers are `Content-Type`, `Authorization`, and `Accept`. Credentials are off because the API uses a bearer token, not cookies. A browser origin other than `FRONTEND_URL` does not receive `Access-Control-Allow-Origin`. There is no wildcard origin. `trust proxy` is off, so client forwarding headers are not trusted.

Rate limits use the in-memory throttler and a one-minute window:

| Route | Limit | Why |
| --- | --- | --- |
| POST `/api/auth/signup` | 5 | Each attempt hashes a password and may write a user |
| POST `/api/auth/signin` | 10 | Online password guessing, and each attempt can run Argon2id |
| GET `/api/auth/me` | 60 | Authenticated read, no password hashing |
| POST `/api/auth/logout` | 60 | Clears the stored token id, no password hashing |

Each process keeps its own counters. Several instances, or a restart, do not share that memory. Redis is not part of this assessment. Automated tests set `DISABLE_THROTTLE=true`, and that switch is honored only when `NODE_ENV` is `test`.

## Checks

```bash
npx prisma validate
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e
npm run test:integration
```

`npm test` does not connect to MongoDB. `npm run test:e2e` mocks Prisma. `npm run test:integration` uses a real database only when `TEST_DATABASE_URL` is set, the database name is exactly `easygenerator_test`, and that name is not the development database. It deletes only the user it created. It does not drop a database. If `TEST_DATABASE_URL` is unset, that suite is skipped.

Latest local run:

| Command | Result |
| --- | --- |
| `npm run build` | Passed |
| `npm run lint` | Passed with no errors or warnings |
| `npm test -- --runInBand` | Passed. 9 suites, 52 tests |
| `npm run test:e2e` | Passed. 2 suites, 14 tests. Database mocked |
| `npm run test:integration` | Skipped. 1 test. `TEST_DATABASE_URL` is not set |

`.env` has no `TEST_DATABASE_URL`. The development database name is `easygenerator`. The harness accepts only `easygenerator_test` and refuses that name when it is also the development database, so schema synchronization was not run and no development data was changed. Real signup, sign-in, duplicate-email, hashing, and profile checks have not run against MongoDB.

An in-process `app.listen()` followed by `app.close()` logged `Connected to MongoDB` and then `Disconnected from MongoDB`. That check only connected to the development database. It did not push a schema, write, or delete. Stopping the process from outside still does not log the disconnect.

