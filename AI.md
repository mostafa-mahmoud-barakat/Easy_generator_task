# AI usage

I guided Cursor (Grok 4.7) with prompts. I set the requirements, the boundaries, and the technical decisions. The assistant wrote the code I asked for. I reviewed the output and kept it only when it matched those decisions. The welcome heading stays exactly `Welcome to the application.`

## Where I depended on AI

I used the assistant for the implementation work: the NestJS API, the React client, the tests, the README files, and the CI workflow. That included signup, sign-in, the protected current-user route, sign-out, password hashing, JWT checks, Helmet, CORS, rate limits, Swagger, forms, validation, the session, and toasts.

## How I guided the work

I prompted in small steps. Each prompt named the stack, the files to read, the user flow, and what to leave out. I asked for tests and the commands to run, then checked those results before I accepted the change. When the screen was wrong, I sent the screenshot and the result I wanted: one red border on an invalid field, and server messages as toasts.

I also directed the corrections: Swagger 11 with NestJS 11, the password-helper name clash, the Jest setup for the ESM packages, the missing `dist/main.js`, CORS limited to the frontend origin, and removal of the database host from an earlier draft of this file.

## Limitations I decided to enhance

I reviewed the limitations and told the assistant how to handle them.

- A reload cleared the session. I chose `sessionStorage` for the open tab, so a reload stays signed in. Sign-out still revokes the token on the server.
- The MongoDB integration suite had not been run. I had it run against a separate database named `easygenerator_test`. It passed.
- CI had not been confirmed on GitHub. I checked the published `main` commit. The CI job passed.
- This file had become a long phase log. I replaced it with this short note.
- I kept signup `409` for an email that is already registered, one sign-in failure message, rate limits in this one API process, and Prisma 6.19.3. The audit suggestion was Prisma 7. I rejected that upgrade.

Passwords use Argon2id. The password is not trimmed, and a space does not count as the special character. The JWT is HS256 and carries a token id. I do not store the raw JWT.
