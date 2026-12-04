# Supabase setup

The backend (FastAPI) owns all application data and connects straight to Postgres
through `DATABASE_URL`. The frontend uses Supabase **only for Auth**
(email sign-up, Google OAuth). This drives the rules below.

## 1. Fill in the environment files

`Source/Backend/.env` (already created, git-ignored):

| Key | Where to find it in the Supabase dashboard |
| --- | --- |
| `DATABASE_URL` | **Connect → Transaction pooler** URI, e.g. `postgresql://postgres.<ref>:<db-password>@aws-0-<region>.pooler.supabase.com:6543/postgres`. Use the pooler: the direct `db.<ref>.supabase.co` host is IPv6-only. |
| `SUPABASE_URL` | **Project Settings → API → Project URL** (`https://<ref>.supabase.co`). Used to fetch the JWKS that verifies Supabase Auth tokens. |

`Source/Frontend/.env` (already created, git-ignored):

| Key | Value |
| --- | --- |
| `REACT_APP_SUPABASE_URL` | same Project URL |
| `REACT_APP_SUPABASE_ANON_KEY` | **Project Settings → API Keys → anon / publishable** key (public by design) |

Never put the `service_role` / secret key in either file; nothing needs it.

## 2. Create tables, rules and sample data

```powershell
cd "Source/Backend"
venv\Scripts\python.exe scripts\setup_supabase.py
```

* creates the 73 tables from `models.py`
* applies `rls_policies.sql`: RLS on for every `public` table, no policies, and
  `anon` / `authenticated` lose all grants, so the public anon key cannot read or
  write app data through the REST Data API. The backend (table owner) is unaffected.
* seeds sample data (idempotent; `--reset` wipes and re-seeds, `--no-seed` skips it,
  `--no-dataset` skips the 360 locations from `Vietnam_tourism_2026.json`)

Re-run the script after adding new models so new tables get RLS too.

## 3. Supabase Auth settings (dashboard)

* **Authentication → URL Configuration**: Site URL `http://localhost:3000`, add
  redirect URLs for `http://localhost:3000` and `capacitor://localhost`.
* **Authentication → Providers → Google**: enable and paste the Google OAuth client
  if you use Google login.

## Sample accounts

All seeded accounts use the test password `TraDaGo@2026`.

| Email | Role | Notes |
| --- | --- | --- |
| `admin@tradago.example.com` | ADMIN | admin dashboard |
| `doanhnghiep1@tradago.example.com` | ENTERPRISE | Hội An Lantern Café: location, BOGO voucher, event, pending location submission |
| `doanhnghiep2@tradago.example.com` | ENTERPRISE | Hải Sản Biển Xanh Đà Nẵng: location, 20% voucher, event |
| `minh@tradago.example.com` | USER | richest profile: completed Hà Nội trip with check-ins, upcoming Đà Nẵng trip, achievements, vouchers |
| `lan@`, `huy@`, `thao@`, `khoa@`, `ngoc@tradago.example.com` | USER | friends, chats, posts, reviews, favourites |
| `choduyet@tradago.example.com` | USER | PENDING (login must be refused) |
| `bikhoa@tradago.example.com` | USER | BANNED (login must be refused) |

QR tokens for testing scans: `TRADAGO-QR-001` … `TRADAGO-QR-008`,
`TRADAGO-NPC-HOADON-001` (one-time, assigned to minh), event QR `EVENT-LANTERN-2026`.
