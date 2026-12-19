# Klasemenku

Aplikasi web mobile-first untuk mencatat dan merekap turnamen PES rumahan (format grup, input skor cepat, klasemen otomatis, dan rekap bulanan).

Lihat spesifikasi lengkap produk di [PRD.md](PRD.md).

## Tech Stack
- **Next.js** (App Router, TypeScript) + **Tailwind CSS** (Modern Game HUD Dark Mode)
- **Supabase** (PostgreSQL, Auth, Row Level Security)
- **Docker** (`output: "standalone"`) & **Docker Compose**
- **GitHub Actions** (CI/CD: lint, typecheck, build, Docker GHCR, Supabase migrations, opsional deploy SSH)

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` dan lengkapi kredensial Supabase:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependensi & jalankan server dev:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:3000`.

## Migrasi Database Supabase

Skema awal ada di `supabase/migrations/20261219000000_init.sql`.
- **Via Supabase CLI:**
  ```bash
  npx supabase link --project-ref <SUPABASE_PROJECT_REF>
  npx supabase db push --remote
  ```
- **Atau manual:** jalankan isi file SQL tersebut di Supabase Dashboard → **SQL Editor**.
- Setelah membuat akun Admin di **Authentication → Users**, matikan opsi **Allow new users to sign up** agar tidak ada pendaftaran publik.

## Menjalankan dengan Docker

```bash
docker compose --env-file .env.local up --build -d
```

Healthcheck endpoint tersedia di `GET /api/health`.

## Konfigurasi GitHub Actions CI/CD

Workflow berada di `.github/workflows/ci-cd.yml`. Tambahkan konfigurasi berikut di **Settings → Secrets and variables → Actions**:

**Variables:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_PROJECT_REF`
- `DEPLOY_ENABLED` *(opsional, isi `true` untuk mengaktifkan job deploy SSH)*
- `APP_PORT` *(opsional, default `3000`)*

**Secrets:**
- `SUPABASE_ACCESS_TOKEN` *(Personal Access Token dari Supabase Dashboard)*
- `SUPABASE_DB_PASSWORD`
- *(Opsional jika `DEPLOY_ENABLED=true`)*: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `GHCR_PULL_TOKEN`
