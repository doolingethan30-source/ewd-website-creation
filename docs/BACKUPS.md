# Database backups

A GitHub Action (`.github/workflows/db-backup.yml`) copies the whole Supabase database every night at 02:00 (South African time) and keeps the last 7 days. The copies are private to this repository.

## One-time setup

1. Supabase → your project → **Connect** (top bar) → **Session pooler** → copy the connection string (`postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-...pooler.supabase.com:5432/postgres`).
2. Replace `[YOUR-PASSWORD]` with your database password (Project Settings → Database → Reset password if you don't know it).
3. GitHub → this repo → **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `SUPABASE_DB_URL`
   - Secret: the full connection string
4. GitHub → **Actions → Database backup → Run workflow** to test. It should finish green in a few minutes.

## Find a backup

GitHub → **Actions → Database backup** → open a run → **Artifacts** → download `ewd-db-YYYY-MM-DD`. It contains `roles.sql.gz`, `schema.sql.gz` and `data.sql.gz`.

## Restore (only if something went badly wrong)

Restore into a **new** Supabase project first and check it, then point the app at it (or ask for help before touching the live database).

```bash
gunzip *.sql.gz
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql \
  --dbname "<new project's connection string>"
```

Uploaded images (Supabase Storage) are not part of these backups.
