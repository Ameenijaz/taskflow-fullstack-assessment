IQT-FSD-2026

# Taskflow

A responsive full-stack task manager with per-user accounts, protected task CRUD, and a live GitHub repository search integration.

## Stack

- Next.js App Router, React, TypeScript, and Node.js route handlers
- MongoDB with Mongoose
- Zod request validation, bcryptjs password hashing, and signed HTTP-only session cookies
- GitHub Search REST API
- Vercel deployment target

## Local setup

Requirements: Node.js 22.12 or later and npm (Node 24 is also supported).

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` to a MongoDB database connection string. For Atlas, create a database user and allow the development machine's IP in Network Access.
3. Generate an application-specific secret and set `AUTH_SECRET`:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

4. Install and start the application:

   ```sh
   npm install
   npm run dev
   ```

5. Open <http://localhost:3000>, create an account, and add tasks. Search for a repository or language in the GitHub panel to exercise the external API integration.

The GitHub API integration uses public, unauthenticated repository search, so no GitHub token is needed. Its unauthenticated rate limit is subject to GitHub's policy.

## Environment variables

| Variable | Required | Description |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB connection string; keep it server-side |
| `AUTH_SECRET` | Yes | Random secret of at least 32 characters used to sign sessions |

Never commit `.env.local` or production credentials.

## REST API

All task endpoints require a valid session cookie. Task reads and writes are scoped to the authenticated user.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create an account and sign in |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Clear the session |
| `GET` | `/api/auth/me` | Read the current user |
| `GET` | `/api/tasks` | List the signed-in user's tasks |
| `POST` | `/api/tasks` | Create a task (`title`, optional `description`) |
| `PATCH` | `/api/tasks/:id` | Update `title`, `description`, and/or `completed` |
| `DELETE` | `/api/tasks/:id` | Delete a task owned by the signed-in user |
| `GET` | `/api/github/repos?q=nextjs` | Search public GitHub repositories |

Responses are JSON. Invalid input returns `400`, unauthenticated task access returns `401`, duplicate registration returns `409`, cross-origin mutation requests return `403`, and missing or unowned task IDs return `404`.

## Database schema

MongoDB creates the `users` and `tasks` collections as records are inserted. Mongoose schema indexes are declared in the models.

### `users`

| Field | Type | Constraints |
|---|---|---|
| `_id` | ObjectId | Primary identifier |
| `name` | String | Required, 2–80 characters |
| `email` | String | Required, normalized to lowercase, unique |
| `passwordHash` | String | Required bcrypt hash; excluded from ordinary queries |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### `tasks`

| Field | Type | Constraints |
|---|---|---|
| `_id` | ObjectId | Primary identifier |
| `userId` | ObjectId | Required owner reference to `users` |
| `title` | String | Required, trimmed, maximum 140 characters |
| `description` | String | Optional, maximum 500 characters |
| `completed` | Boolean | Required; defaults to `false` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Compound index: `{ userId: 1, completed: 1, updatedAt: -1 }`, to support per-user task filtering and sort order.

## Security notes

- Passwords are hashed with bcrypt; request bodies are schema-validated and password size is limited to bcrypt's 72-byte input limit.
- Sessions are signed, seven-day JWTs stored in `HttpOnly`, `SameSite=Strict` cookies (`Secure` in production); secrets are read only on the server.
- Mutations reject cross-site fetches and mismatched `Origin` headers. The origin check recognizes reverse-proxy forwarded host/protocol headers so same-site browser requests continue to work behind Vercel or a local proxy. Every task query includes the authenticated owner's ID.
- Response security headers include `nosniff`, frame denial, a strict referrer policy, and a restrictive Permissions Policy.
- GitHub search is proxied through a fixed server-side endpoint with bounded query size, timeout, and upstream error handling.
- For a production launch, add distributed rate limiting/monitoring for authentication endpoints, configure TLS and secure database network access, and follow the deployment provider's secret-management guidance.

## Checks

```sh
npm run lint
npm test
npx tsc --noEmit
npm run build
```

## Deployment

### Publish to GitHub

The project is published at [Ameenijaz/taskflow-fullstack-assessment](https://github.com/Ameenijaz/taskflow-fullstack-assessment). The live app is [taskflow-fullstack-assessment.vercel.app](https://taskflow-fullstack-assessment.vercel.app/).

To publish future local changes, confirm the GitHub CLI identity is the repository owner:

```sh
gh auth status
gh api user --jq .login
git push origin main
```

### Deploy to Vercel

Vercel is connected to the GitHub repository and serves the production app at the live URL above. Push changes to `main` to trigger a production deployment. Keep `MONGODB_URI` and `AUTH_SECRET` set as server-side Vercel environment variables; never commit `.env` or paste secret values into chat. Restrict MongoDB Atlas network access as tightly as the Vercel setup permits.

**Security action:** the local session-signing secret was exposed in an IDE selection. Rotate `AUTH_SECRET` in Vercel and `.env`, then redeploy; this invalidates current sessions. Generate the replacement locally, enter it only in the Vercel dashboard and local `.env`, and do not send it over chat.

Live smoke checks completed: home page returns `200`, `/api/auth/me` returns `200` when signed out, task listing returns `401` when unauthenticated, and GitHub repository search returns `200` with results. Authenticated task create/update/complete/reopen/delete has also been tested against MongoDB locally.
