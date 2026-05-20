# Prisma database workflow

## ⚠️ Production safety

**Never** on production or shared staging databases:

- `prisma migrate reset`
- `prisma db push --accept-data-loss`
- `prisma db push --force-reset`
- Any command that drops data or rewrites history without a reviewed migration

Production schema changes must go through **versioned SQL migrations** in `prisma/migrations/` and be applied with:

```bash
npm run db:migrate:deploy
```

Use `DIRECT_URL` (session/direct Postgres port) when running migrate commands against Supabase.

---

## Local development

Fast iteration against a **local or disposable** database:

1. Edit `prisma/schema.prisma`.
2. Sync schema to the database (no migration file):

   ```bash
   npm run db:push:dev
   ```

3. Regenerate the client after schema changes:

   ```bash
   npm run db:generate
   ```

4. Optional seed data:

   ```bash
   npm run db:seed
   ```

When a change is ready to ship, create a migration from your dev database:

```bash
npm run db:migrate:dev -- --name describe_the_change
```

Commit the new folder under `prisma/migrations/`. Do not edit applied migration SQL in production without a new migration.

---

## Production / CI

1. Set `DATABASE_URL` (pooler) and `DIRECT_URL` (direct) in the environment.
2. Apply pending migrations only:

   ```bash
   npm run db:migrate:deploy
   npm run db:generate
   ```

3. Deploy the application. The Next.js app **does not** run Prisma CLI commands at runtime.

`postinstall` runs `prisma generate` to build the client — it does not modify the database.

---

## Scripts reference

| Script | Command | Use |
|--------|---------|-----|
| `db:generate` | `prisma generate` | Regenerate Prisma Client after schema changes |
| `db:push:dev` | `prisma db push` | **Local dev only** — sync schema without migrations |
| `db:migrate:dev` | `prisma migrate dev` | Create/apply migrations in development |
| `db:migrate:deploy` | `prisma migrate deploy` | **Production** — apply pending migrations |
| `db:seed` | `tsx prisma/seed.ts` | Idempotent seed (templates, optional admin row) |
| `db:studio` | `prisma studio` | Browse data locally |

---

## Migration-ready changes

Going forward:

1. Model changes belong in `schema.prisma`.
2. Generate SQL via `npm run db:migrate:dev` (or diff from a pushed dev DB, then review SQL).
3. Review migration files before merge — no destructive drops on live tables without a data plan.
4. Deploy with `db:migrate:deploy` only.

Existing history lives under `prisma/migrations/`; keep that chain linear and never reset production to replay it.
