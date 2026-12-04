# Easygenerator full-stack assessment

A small learning-workspace client and API. A person can register, sign in, open one protected page, and sign out.

This repository was built for the Easygenerator full-stack technical assessment. It is not an official Easygenerator product.

## What is implemented

- Signup with email, name, and password checks.
- Sign-in with email and password.
- Argon2id password hashes and a short-lived HS256 JWT.
- `GET /api/auth/me`, which requires that token.
- An application page whose heading is exactly `Welcome to the application.`
- Sign-out that drops the in-memory token and private cached profile.
- Helmet, CORS, and in-memory rate limits.
- Swagger UI in development only.

Not included: a health endpoint, refresh tokens, password reset, email verification, social sign-in, roles, Redux, Redis, or a course dashboard.

## Stack

| Area | Choice |
| --- | --- |
| API | NestJS 11, Prisma 6.19.3, MongoDB |
| Passwords and tokens | Argon2id, `@nestjs/jwt` |
| Client | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Client data | Axios, TanStack Query, React Hook Form, Zod |
| Tests | Jest and Supertest on the API, Vitest and Testing Library on the client |

The client path is component, custom hook, TanStack Query, API service, Axios, NestJS. The access token stays in memory. A reload requires sign-in again.

## Repository

```text
backend/     NestJS API, Prisma schema, unit and HTTP tests
frontend/    React client
.github/     CI workflow
AI.md        Record of the AI-assisted implementation
```

## Prerequisites

- Node.js 22
- npm
- A MongoDB database, including MongoDB Atlas

## Backend

```bash
cd backend
npm install
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env`.

Fill `.env` with your own values. Do not commit it.

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development` while working locally. Swagger is mounted only in development |
| `PORT` | API port. The example uses `3000` |
| `DATABASE_URL` | `mongodb://` or `mongodb+srv://` URL. The database name is the path, for example `easygenerator` |
| `JWT_SECRET` | At least 32 characters |
| `JWT_EXPIRES_IN` | Token lifetime in seconds |
| `FRONTEND_URL` | Exact browser origin, for example `http://localhost:5173` |
| `TEST_DATABASE_URL` | Optional. Used only by `npm run test:integration` |

For Atlas, remove the angle brackets from the connection-string template. Percent-encode reserved characters in the username or password. `DB_NAME` is not read by the API. Prisma uses the database name inside `DATABASE_URL`.

```bash
npx prisma validate
npx prisma generate
npx prisma db push
npm run start:dev
```

`prisma db push` creates the `users` collection and the unique email index. It does not seed data.

The API is at `http://localhost:3000/api`. In development, Swagger is at `http://localhost:3000/api/docs`.

| Method | Path | Auth | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | No | 201 `{ id, name, email }` |
| POST | `/api/auth/signin` | No | 200 `{ accessToken, user }` |
| GET | `/api/auth/me` | Bearer JWT | 200 `{ id, name, email }` |
| POST | `/api/auth/logout` | Bearer JWT | 204. Clears the stored token id |

Signup trims and lowercases email, trims the name, and does not trim the password. The password must be 8–128 characters and include a letter, a number, and a special character that is not whitespace. Sign-in uses the same email rules and only requires a non-empty password up to 128 characters.

## Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

`VITE_API_BASE_URL` should be `http://localhost:3000/api`. Do not put secrets in frontend environment files.

Open `http://localhost:5173/signup`, `http://localhost:5173/signin`, or `http://localhost:5173/application`.

Run the API and the client in two terminals. Create an account, sign in, confirm the welcome heading, reload the page and sign in again, then sign out.

## Tests

Backend, from `backend`:

```bash
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e
npm run test:integration
```

`npm test` does not connect to MongoDB. `npm run test:e2e` mocks Prisma. `npm run test:integration` runs only when `TEST_DATABASE_URL` names a database `easygenerator_test` that is not the development database. It deletes only the user that run created. If the variable is unset, the suite is skipped. Do not point it at the development database.

Frontend, from `frontend`:

```bash
npm run build
npm run lint
npm test
```

Frontend tests mock HTTP. They do not start the API or MongoDB.

## CI

`.github/workflows/ci.yml` runs on pushes and pull requests. One job installs the API with `npm ci`, generates the Prisma client, then builds, lints, and runs the unit and mocked HTTP tests. The other job does the same build, lint, and test steps for the client. Both cache npm from the committed lockfiles. The API job uses a local placeholder MongoDB URL and a placeholder JWT secret. It does not call Atlas and it does not run `npm run test:integration`.

This workflow file has not been executed on GitHub yet. A green local run does not by itself mean the GitHub job has passed.

## Security notes

- Passwords are hashed with Argon2id. The API never returns `passwordHash`.
- The JWT is not stored in `localStorage`.
- CORS allows only the configured frontend origin. Rate limits are counted per process, not through `X-Forwarded-For`.
- `.env` files are gitignored. Examples contain placeholders only.

## Limitations

- A reload clears the session. There is no refresh token.
- Signup returns 409 when the email is already registered. Sign-in uses one message for an unknown email and a wrong password.
- Rate-limit counters reset when the process restarts.
- Real MongoDB integration stays skipped until `TEST_DATABASE_URL` is set to an isolated `easygenerator_test` database.
- `npm audit` in `backend` still reports Prisma CLI advisories. The offered fix is Prisma 7, which was not applied. See `AI.md`.
- The production client is split by route. The initial chunk is under Vite's 500 kB notice. React DOM remains most of that chunk.
