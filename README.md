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

The intended repository is `https://github.com/Ameenijaz/taskflow-fullstack-assessment`. The local project is committed, but publishing requires authorization to the correct GitHub account.

1. Sign in at [github.com](https://github.com) as `Ameenijaz` and create a **public** repository named `taskflow-fullstack-assessment`. Do not initialize it with another README, license, or `.gitignore`; this local repository already has a commit history.
2. Authenticate Git from your own terminal with the GitHub CLI browser device flow:

   ```sh
   brew install gh
   gh auth login --hostname github.com --git-protocol https --web
   gh auth status
   gh api user --jq .login
   ```

   Complete the browser authorization while signed in as `Ameenijaz`. Confirm the last command prints exactly `Ameenijaz` before pushing. Do not paste passwords, access tokens, or device codes into chat.
3. From this project directory, connect and push:

   ```sh
   git remote add origin https://github.com/Ameenijaz/taskflow-fullstack-assessment.git
   git push -u origin main
   ```

The GitHub MCP connection available in this workspace identified itself as a different account (`ameenijaz07`), so it was not used to publish anything to your account. Signing into a GitHub web page alone does not change that separate integration identity.

### Deploy to Vercel

After publishing, import the repository into Vercel. In the Vercel project settings, add `MONGODB_URI` and `AUTH_SECRET` as server-side environment variables for the deployment environment, then deploy. Configure MongoDB Atlas network access for the selected Vercel plan/integration; avoid an unrestricted public database allowlist. Never commit `.env` or paste secret values into chat. After deploying, test registration, sign-in, task create/edit/delete, completion and reopening, and the GitHub integration at the live URL.
