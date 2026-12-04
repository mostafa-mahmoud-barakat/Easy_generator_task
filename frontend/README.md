# Frontend

React and TypeScript client for the Easygenerator assessment. Screens call hooks, hooks call TanStack Query, and services call the NestJS API through one Axios client.

## Setup

Requirements: Node.js 22.

Start the API from `backend` first, then:

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

On macOS or Linux, use `cp .env.example .env`.

`VITE_API_BASE_URL` is the only frontend setting. It is the API origin plus the `/api` prefix, for example `http://localhost:3000/api`. Do not put secrets in frontend environment files. `.env` is gitignored.

## Routes

- http://localhost:5173/signup
- http://localhost:5173/signin
- http://localhost:5173/application

`/` goes to sign-in when there is no session and to the application when there is one. Signed-out visits to `/application` return to sign-in. Signed-in visits to the auth pages return to the application.

The access token stays in `sessionStorage` for this tab. Reloading the page keeps the session until the token expires or the person signs out. The token is not stored in `localStorage`.

## Manual check with the API

1. Create an account. The app returns to sign-in and shows that the account is ready.
2. Sign in. The application page says `Welcome to the application.`
3. Reload the browser. The welcome page is still shown.
4. Use Sign out. The profile text is gone and sign-in is shown again.
5. Repeat signup with the same email and confirm the duplicate-email message.
6. Sign in with a wrong password and confirm the generic credentials message.

## Checks

```bash
npm run build
npm run lint
npm test
```

Lint uses Oxlint. Tests use Vitest and mock HTTP. They do not start the API or MongoDB.
