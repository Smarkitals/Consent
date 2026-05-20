# Smarkitals Consent Portal

Next.js application for client consent workflows (ITR/GST engagements), staff admin console, OTP verification, and audit trails.

## Getting started (local)

1. Copy environment template:

   ```bash
   cp .env.example .env
   ```

2. Fill in `.env` with values from your Supabase and Resend dashboards. **Do not commit `.env`.**

3. Install dependencies and prepare a **local** database:

   ```bash
   npm install
   npm run db:push:dev
   npm run db:generate
   npm run db:seed
   ```

   For an existing database that already has migrations applied, use `npm run db:migrate:dev` instead of `db:push:dev`. See [Database workflow](#database-workflow-prisma) below.

4. Run the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

### Environment validation

On server startup, the app checks required variables (see `.env.example`). In **development**, missing values log a warning and some features may be unavailable. In **production** (`NODE_ENV=production`, including `next build`), missing or placeholder values cause a clear startup error.

Required variables:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Prisma connection (pooled URL for Supabase) |
| `DIRECT_URL` | Direct Postgres session (migrations, `prisma migrate`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key (client + middleware) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role (server-only; keep secret) |
| `RESEND_API_KEY` | Transactional email |
| `NEXT_PUBLIC_SITE_URL` | Public origin for consent links and metadata |

Also set `CONSENT_INVITE_SECRET` (long random string) before sending real consent links in production.

## Production setup

### 1. Secrets and git

- Ensure `.env` is listed in `.gitignore` and **never** pushed to the repository.
- If `.env` was ever committed, remove it from git history, rotate **all** exposed keys (Supabase, Resend, database password), and issue new credentials.
- Store production secrets only in your host’s secret manager (e.g. Vercel Environment Variables, Railway, Fly.io secrets).

### 2. Database (Supabase Postgres)

1. Create a Supabase project (or use existing Postgres).
2. Set **`DATABASE_URL`** to the **connection pooling** URI (port `6543`, `?pgbouncer=true` when applicable).
3. Set **`DIRECT_URL`** to the **direct** session URI (port `5432`) for migrations.
4. Deploy schema (migrations only — never `db push` or reset on production):

   ```bash
   npm run db:migrate:deploy
   npm run db:generate
   ```

5. Provision staff: create users in Supabase Auth and matching `User` rows in Prisma with roles `ADMIN`, `STAFF`, or `VIEWER`.

### 3. Supabase Auth

1. Enable Email provider in Supabase Authentication.
2. Set **`NEXT_PUBLIC_SUPABASE_URL`** and **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** (Project Settings → API).
3. Set **`SUPABASE_SERVICE_ROLE_KEY`** server-side only — never prefix with `NEXT_PUBLIC_`.
4. Add your production site URL to Supabase **Redirect URLs** and **Site URL** if using OAuth or email links.

### 4. Email (Resend)

1. Verify your sending domain in Resend.
2. Set **`RESEND_API_KEY`** in production secrets.
3. Confirm the from-address in `src/lib/resend.ts` matches your verified domain.

### 5. Application URL and encryption

1. Set **`NEXT_PUBLIC_SITE_URL`** to your public origin (e.g. `https://consent.example.com`) with no trailing slash.
2. Set **`CONSENT_INVITE_SECRET`** to a long random value (32+ characters). Required for storing consent invite payloads for staff copy/resend.

### 6. Deploy (e.g. Vercel)

1. Connect the repository.
2. Add all required environment variables for **Production** (and Preview if needed).
3. Build command: `npm run build` (fails fast if required env is missing).
4. Run `npm run db:migrate:deploy` against production using `DIRECT_URL` as part of release (CI job or manual step before traffic).

### 7. Post-deploy checks

- Staff can sign in at `/admin/login`.
- Dashboard loads without env warnings in server logs.
- Test consent email in a staging engagement before go-live.
- Confirm `/api/test-email` is disabled or protected via `TEST_EMAIL_SECRET` in production.

## Database workflow (Prisma)

| Environment | How to apply schema changes |
|-------------|----------------------------|
| **Local development** | `npm run db:push:dev` — sync `schema.prisma` to your dev DB without migration files (fast iteration). |
| **Production** | `npm run db:migrate:deploy` — apply SQL migrations from `prisma/migrations/` only. |

**Never on production:** `prisma migrate reset`, `prisma db push`, or `prisma db push --accept-data-loss`. The production database must not be reset.

When a schema change is ready to release:

1. Create a migration locally: `npm run db:migrate:dev -- --name your_change_name`
2. Review the SQL under `prisma/migrations/`
3. Commit the migration files
4. Deploy with `npm run db:migrate:deploy` before or during app rollout

Details: [`prisma/README.md`](prisma/README.md)

The application does **not** invoke Prisma CLI at runtime (`migrate`, `db push`, or `reset`). Only `prisma generate` runs on `npm install` to build the client.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build (validates env) |
| `npm run start` | Production server |
| `npm run db:generate` | Regenerate Prisma Client |
| `npm run db:push:dev` | Sync schema to dev DB (**local only**) |
| `npm run db:migrate:dev` | Create/apply migrations in development |
| `npm run db:migrate:deploy` | Apply pending migrations (**production**) |
| `npm run db:seed` | Seed templates and optional admin profile |
| `npm run db:studio` | Prisma Studio (local) |

## Security notes

- No API keys or database passwords belong in source code.
- Use `.env.example` only for **placeholder** documentation.
- Restrict `SUPABASE_SERVICE_ROLE_KEY` and `RESEND_API_KEY` to server runtime.
- Rotate credentials immediately if they appear in git, logs, or client bundles.

## Learn more

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma](https://www.prisma.io/docs)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
