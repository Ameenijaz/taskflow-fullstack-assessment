IQT-FSD-2026

# Full Stack Developer Assessment Submission

## Submission links

- **GitHub repository:** [Ameenijaz/taskflow-fullstack-assessment](https://github.com/Ameenijaz/taskflow-fullstack-assessment) — public repository, published under the verified account.
- **Live demo:** [taskflow-fullstack-assessment.vercel.app](https://taskflow-fullstack-assessment.vercel.app/).
- **Local setup and database schema:** See [README.md](./README.md).
- **Commits:** `b2781b0`, `7e26471`, and `65a06b9`; published on `main`.
- **GitHub commit showing the API integration:** [b2781b0](https://github.com/Ameenijaz/taskflow-fullstack-assessment/commit/b2781b0).
- **API integration screenshot:** [GitHub repository search](./docs/screenshots/github-integration.png) — captured from the running app with live API results.

## Assessment requirement checklist

| Requirement | Implementation / evidence |
|---|---|
| Responsive task interface | Responsive Next.js/React UI with task list, loading/empty/error states, filters, and mobile layout. |
| Add, edit, delete tasks | Task composer and edit/delete controls connected to protected REST endpoints. |
| Mark task complete | Accessible checkbox updates completion immediately, persists via `PATCH`, and rolls back with an error if saving fails. Tested both directions in the browser against MongoDB. |
| REST API | `GET`/`POST /api/tasks`, `PATCH`/`DELETE /api/tasks/:id`; authentication and ownership enforced server-side. |
| Database and schema | MongoDB/Mongoose `users` and `tasks` models, ownership reference, timestamps, and compound task-list index; details in [README.md](./README.md). |
| Third-party API | Server-side GitHub public repository search; API implementation and screenshot below. |
| Setup instructions | [README.md](./README.md), `.env.example`, Node version requirement, and run/test commands. |
| Four architecture answers | Included below; each is under 300 words. |
| Video | A 2–3 minute one-take script is included below; the applicant still needs to record and submit the actual video. |
| Instruction check | `IQT-FSD-2026` is the first line of this document and is visible in the running application's header. |

## Step 3 — API integration

- **API used:** GitHub REST API, `GET https://api.github.com/search/repositories`.
- **Implementation:** The app sends a bounded repository query to its own `/api/github/repos` route. That server-side route calls GitHub, requests the top five repositories by stars, maps the fields used by the interface, applies an eight-second timeout, and returns a user-friendly error on rate limit or upstream failure. The browser never calls a third-party endpoint with a secret; GitHub's public unauthenticated search requires no token for this demo.
- **Screenshot:** [GitHub integration screenshot](./docs/screenshots/github-integration.png), captured after searching for `nextjs` in the running app.
- **Commit:** [Initial implementation containing the GitHub API integration](https://github.com/Ameenijaz/taskflow-fullstack-assessment/commit/b2781b0).
- **Live verification:** GitHub search returned repository results from the deployed application.

## Step 4 — Code review and architecture answers

### What steps would you take to secure a web application?

I would use HTTPS everywhere, store secrets in a managed secret store, and keep privileged operations on the server. I would hash passwords with a modern adaptive algorithm, use secure HTTP-only cookies, protect state-changing requests against CSRF, validate and normalize every input, and enforce authorization at the API and data-query layers. I would apply least privilege to database and cloud identities, avoid exposing sensitive fields, configure security headers, and protect authentication and expensive endpoints with rate limits. I would also keep dependencies patched, audit logs for sensitive actions, monitor failures, and run automated security checks and tests in CI. In this app, task queries are scoped to the signed-in owner, requests are validated with Zod, and mutations reject cross-origin requests.

### How would you improve the performance of a slow React application?

I would profile first with React DevTools and browser performance traces, then identify whether the bottleneck is rendering, network, or bundle size. I would remove unnecessary renders by keeping state local and stabilizing expensive calculations or callbacks only where measurements justify it. I would split routes and defer non-critical code, optimize images and fonts, and reduce duplicate API requests through caching and pagination. For long lists I would virtualize rows; for slow interactions I would debounce search or use transitions. Finally, I would compare real-user metrics and test the change against the original bottleneck rather than adding memoization everywhere.

### Explain SQL vs NoSQL databases and when you would use each.

SQL databases organize data into related tables with defined schemas, constraints, and transactions. I would choose PostgreSQL or MySQL when relationships, transactional integrity, joins, and reporting are central—for example, orders, payments, or task assignments. NoSQL databases such as MongoDB store flexible documents and can fit evolving or nested records with document-oriented access patterns. I would use MongoDB when the application naturally reads and writes a document as a unit and schema flexibility is useful. The choice should follow access patterns and consistency requirements, not a blanket claim that one type scales better. Taskflow uses MongoDB documents for users and tasks, with an explicit owner reference and an index tailored to the list query.

### How would you deploy a full-stack application to AWS, Azure, or Google Cloud?

I would build and test in CI, store secrets in the cloud secret manager, and deploy the web/API service to a managed platform such as AWS App Runner/ECS, Azure Container Apps, or Google Cloud Run. I would use a managed database with private or tightly restricted network access, configure TLS and a custom domain, and separate development/staging/production settings. CI would run lint, tests, and a production build before publishing an immutable container or deployment artifact. I would add health checks, structured logs, metrics, alerts, backups, and a rollback strategy. For this assessment I chose Vercel for the unified Next.js UI and Node.js route handlers, with MongoDB Atlas; the same app could be containerized for one of the cloud runtimes above.

## Step 1 — Video submission (2–3 minutes, one take)

Begin with the exact instruction-check phrase. Record the following as a single, unedited take; speak naturally and do not make unsupported claims about years of experience.

> **IQT-FSD-2026.** Hi, I’m Ameen Ijaz. I’m a full-stack engineer at Binary Tech, where I work on AdPrompt AI, an AI marketing platform for small businesses. I enjoy owning features end to end—from the user experience and API design through data modeling, deployment, and production support.
>
> You should hire me because I combine practical full-stack delivery with a strong focus on reliability and security. I’m comfortable taking an ambiguous feature, breaking it into manageable pieces, collaborating with teammates, and validating the result rather than stopping when the code compiles.
>
> One application I’ve worked on is AdPrompt’s AI assistant. I built the backend retrieval pipeline for uploaded business documents: extracting and summarizing content, generating embeddings, and retrieving relevant passages with MongoDB Atlas Vector Search. I made retrieval tenant-aware by filtering on the authenticated business and user, and added an LLM step that decides whether retrieval is needed and rewrites the query. I also contributed substantially to the assistant interface, including file attachments, message history, and feedback flows.
>
> My strongest technologies are TypeScript, React and Next.js on the frontend, and Node.js with NestJS on the backend. I’ve used MongoDB for application data and vector search, and Redis and BullMQ for background jobs. I like this stack because the shared language makes it easy to carry types and product behavior across the API and UI, while still keeping clear service boundaries.
>
> A technical challenge I solved was a refresh-token stampede. When users returned to a stale browser tab, many components could detect an expired session at once and start separate refresh requests. I changed the flow to use a shared in-flight refresh promise, so concurrent callers awaited the same refresh and received the updated session. I added a regression test to protect the behavior.
>
> I’d bring that same ownership, careful problem-solving, and communication to this role. Thank you for considering my application.

## Before submitting

1. Rotate the session-signing secret in Vercel and the local `.env` because its value was exposed in the IDE selection; redeploy after changing it. This invalidates existing sessions.
2. Record the video in one take, 2–3 minutes long, starting with `IQT-FSD-2026`.
3. Submit the repository, live demo, setup/schema, screenshot, commit, completed architecture answers, and recorded video together.
