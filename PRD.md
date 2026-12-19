# Product Requirements Document (PRD) — Klasemenku

| Metadata | Detail |
| :--- | :--- |
| **Nama Produk** | **Klasemenku** |
| **Versi Dokumen** | v1.0 (MVP) |
| **Tanggal** | 19 Desember 2026 |
| **Platform** | Web App (Mobile-First, Responsif) |
| **Tech Stack** | Next.js (App Router) + Supabase (PostgreSQL & Auth) + Tailwind CSS |
| **Infra & CI/CD** | Docker (Standalone) + Docker Compose + GitHub Actions (GHCR & Supabase Migrations) |
| **Tema UI** | Modern Game HUD / Esports Dark Mode (lihat bagian 7) |

---

## 1. Ringkasan Produk (Product Overview)

### 1.1 Latar Belakang & Masalah
Setiap kali mengadakan mabar / turnamen PES (eFootball) di rumah bersama teman-teman, hasil pertandingan tidak pernah terekap dengan rapi. Catatan skor sering hilang, klasemen akhir hanya diingat sekilas, dan di akhir bulan tidak ada data siapa yang paling konsisten menang, paling subur mencetak gol, atau paling sering jadi juara.

### 1.2 Solusi
**Klasemenku** adalah aplikasi web ringan untuk mencatat, mengelola, dan merekap turnamen PES rumahan dengan format grup (liga). Host/Admin dapat membuat turnamen dalam hitungan detik, menginput skor langsung dari HP saat pertandingan selesai, dan membagikan link klasemen serta rekap bulanan ke grup WhatsApp tongkrongan tanpa mengharuskan teman-teman untuk login.

### 1.3 Tujuan Produk (Objectives)
1. **Pencatatan cepat tanpa ganggu mabar:** Membuat turnamen dan input skor cukup lewat HP dalam beberapa ketukan.
2. **Klasemen akurat & otomatis:** Menghilangkan hitung manual poin dan selisih gol.
3. **Rekap bulanan konsisten:** Menggabungkan performa seluruh turnamen dalam satu bulan menjadi papan peringkat dan statistik bulanan.
4. **Mudah dibagikan:** Teman-teman bisa memantau klasemen & rekap bulanan secara publik lewat link.

---

## 2. Target Pengguna & Hak Akses

| Role | Deskripsi | Hak Akses |
| :--- | :--- | :--- |
| **Admin (Host)** | Pemilik rumah / penyelenggara turnamen yang login menggunakan akun terdaftar. | - Login & Logout<br>- Kelola daftar pemain (Master Players)<br>- Buat, edit, selesaikan, dan hapus turnamen<br>- Generate jadwal pertandingan & tambah/edit/hapus skor |
| **Penonton / Peserta (Public)** | Teman-teman yang ikut bermain atau menonton. **Tidak perlu login.** | - Melihat daftar turnamen<br>- Melihat klasemen & hasil pertandingan tiap turnamen<br>- Melihat halaman Rekap Bulanan<br>- Membuka link yang dibagikan via WhatsApp |

---

## 3. Ruang Lingkup (Scope)

### 3.1 In-Scope (MVP v1.0)
- Autentikasi khusus Admin menggunakan Supabase Auth (Email & Password).
- Master Daftar Pemain (menjaga konsistensi nama lintas turnamen untuk akurasi rekap bulanan).
- Pembuatan Turnamen format grup (Judul, Tanggal, dan Pilihan Peserta).
- Pengelolaan pertandingan yang fleksibel: bisa **tambah match bebas** (pilih Pemain A vs B) maupun **auto-generate jadwal otomatis** (*round-robin*: semua peserta bertemu semua) secara opsional.
- Input & edit skor pertandingan yang ramah layar HP (*mobile-first*).
- Perhitungan tabel klasemen otomatis dengan aturan tie-breaker standar sepak bola.
- Halaman Rekap Bulanan (filter berdasarkan Bulan & Tahun) beserta statistik ringkas.
- Tombol *Copy Link* untuk berbagi halaman turnamen atau rekap bulanan secara publik.

### 3.2 Out-of-Scope (Rencana v2.0+)
- Format sistem gugur (*knockout / bracket*) atau grup + semifinal/final.
- Pencatatan nama klub/tim PES yang digunakan per pertandingan.
- Multi-admin / pendaftaran akun publik (*public sign-up*).
- Statistik *head-to-head* mendalam antar dua pemain tertentu.
- Export klasemen langsung menjadi gambar (PNG) untuk WhatsApp Story.

---

## 4. Fitur Utama & Persyaratan Fungsional

### 4.1 Autentikasi Admin
- Halaman `/login` hanya untuk Admin (tidak ada tombol registrasi publik; akun Admin dibuat langsung melalui Supabase Dashboard atau seed awal).
- Status login disimpan menggunakan session cookie (`@supabase/ssr`).
- Jika Admin sudah login, tombol aksi manajemen (Buat Turnamen, Input Skor, Kelola Pemain, Logout) akan muncul di UI. Jika belum login, semua tombol mutasi disembunyikan dan seluruh endpoint/query mutasi diblokir di sisi server & database (RLS).

### 4.2 Master Daftar Pemain
- Admin dapat menambah pemain baru dengan field:
  - **Nama** (wajib, unik agar tidak duplikat)
  - **Nama Panggilan / Inisial** (opsional, untuk tampilan ringkas di HP)
- Admin dapat mengedit nama pemain atau menonaktifkan (`is_active = false`) pemain yang sudah jarang ikut main tanpa menghapus riwayat pertandingannya.
- Saat membuat turnamen baru, Admin dapat memilih peserta dari daftar yang ada **atau** menambah pemain baru secara cepat (*quick-add*) langsung dari form turnamen.

### 4.3 Manajemen Turnamen (Format Grup)
- Admin membuat turnamen baru dengan data simpel:
  - **Judul Turnamen** (wajib, contoh: *"PES Malam Minggu #12"*)
  - **Tanggal** (wajib, default tanggal hari ini — digunakan sebagai acuan pengelompokan Rekap Bulanan)
  - **Peserta** (minimal 2 pemain dipilih dari Master Pemain; peserta baru juga bisa ditambahkan belakangan saat turnamen masih berjalan)
- Status turnamen:
  - `ongoing`: Sedang berlangsung (pertandingan dan skor masih aktif ditambah/diubah).
  - `completed`: Selesai (klasemen terkunci sebagai hasil akhir, menentukan juara turnamen untuk rekap bulanan; tetap bisa dibuka kembali oleh Admin jika ada salah input).
- Admin dapat mengedit judul/tanggal atau menghapus turnamen (dengan konfirmasi).

### 4.4 Pertandingan & Input Skor (Bebas + Opsi Auto-Generate)
Admin bebas mengatur jalannya pertandingan tanpa terikat aturan jumlah leg:
- **Tambah Match Bebas (Manual):** Admin cukup pilih Pemain A vs Pemain B dari daftar peserta turnamen, lalu langsung isi skornya (atau simpan dulu sebagai jadwal belum dimainkan). Cocok saat main santai/acak sesuai giliran stik.
- **Auto-Generate Jadwal (Opsional):** Tersedia tombol 1-klik **"Generate Jadwal Otomatis"** (baik saat turnamen dibuat maupun di dalam halaman turnamen) untuk otomatis membuatkan seluruh pasangan *round-robin* (semua peserta bertemu semua 1x). Jika ingin main putaran tambahan, Admin bisa menekan tombol tersebut lagi atau menambah match manual kapan saja.
- **Input Skor Cepat (Mobile-First):**
  - Tap pertandingan → muncul form/modal skor untuk Pemain A vs Pemain B.
  - Mendukung tombol cepat `+` / `-` atau input angka numerik langsung (`inputMode="numeric"`).
  - Skor minimal `0` (bilangan bulat non-negatif).
  - Skor dapat dikosongkan kembali (reset menjadi belum dimainkan), diedit, atau pertandingannya dihapus jika salah input.
- Pertandingan dikelompokkan/ditandai secara jelas antara **Belum Dimainkan** dan **Selesai**.

### 4.5 Perhitungan Klasemen Otomatis
Klasemen dihitung secara dinamis dari seluruh pertandingan di turnamen tersebut yang sudah memiliki skor (`home_score IS NOT NULL AND away_score IS NOT NULL`).

- **Sistem Poin:**
  - Menang (`M` / `W`): **3 poin**
  - Seri (`S` / `D`): **1 poin**
  - Kalah (`K` / `L`): **0 poin**
- **Kolom Tabel Klasemen:**
  - `#` (Peringkat), `Pemain`, `Main` (MP), `M`, `S`, `K`, `GM` (Gol Masuk / GF), `GK` (Gol Kebobolan / GA), `SG` (Selisih Gol / GD), `Poin` (Pts).
  - *Catatan responsif HP:* Kolom prioritas yang selalu terlihat jelas adalah `#`, `Pemain`, `Main`, `SG`, `Poin`, sementara detail `M/S/K/GM/GK` tetap bisa dilihat dengan scroll horizontal halus atau tampilan ringkas.
- **Aturan Urutan / Tie-Breaker (berurutan):**
  1. Poin tertinggi (`Pts`)
  2. Selisih Gol tertinggi (`SG = GM - GK`)
  3. Gol Masuk terbanyak (`GM`)
  4. Jumlah Kemenangan terbanyak (`M`)
  5. Urutan abjad nama pemain (A–Z)
- Peringkat 1 pada turnamen berstatus `completed` otomatis ditandai sebagai **Juara Turnamen** (🏆).

### 4.6 Rekap Bulanan
Halaman khusus untuk melihat akumulasi seluruh turnamen dalam satu bulan tertentu berdasarkan kolom `date` pada turnamen.

- **Filter Periode:** Dropdown / selector **Bulan & Tahun** (default: bulan berjalan).
- **Kartu Highlight Bulanan:**
  - **Pemain Terbaik / Poin Terbanyak** di bulan tersebut
  - **Juara Terbanyak** (jumlah trofi juara dari turnamen berstatus `completed` di bulan itu)
  - **Top Skor** (total gol masuk terbanyak)
  - **Lumbung Gol** (total kebobolan terbanyak — opsional/fun stat untuk tongkrongan)
- **Tabel Klasemen Akumulasi Bulanan:**
  - Menggabungkan seluruh pertandingan yang sudah dimainkan di semua turnamen pada bulan terpilih.
  - Kolom: `#`, `Pemain`, `Turnamen Diikuti`, `Juara` (🏆), `Main`, `M`, `S`, `K`, `GM`, `GK`, `SG`, `Poin`, `Win Rate (%)`.
  - Urutan default: `Poin` tertinggi → `SG` → `GM` (dengan opsi ganti urutan berdasarkan `Win Rate` atau `Juara`).
- **Daftar Riwayat Turnamen Bulan Ini:**
  - Menampilkan semua turnamen yang berlangsung pada bulan terpilih (judul, tanggal, status, dan pemenang/pemuncak klasemen sementara) dengan link menuju detail turnamen.

### 4.7 Berbagi Link (Public Share)
- Tombol **Salin Link** di halaman detail turnamen dan halaman rekap bulanan (dengan feedback toast *"Link disalin!"*).
- Link dapat langsung dibuka oleh siapa saja tanpa login.

---

## 5. Alur Pengguna (User Flows)

```mermaid
flowchart TD
    subgraph Admin["Alur Admin (Host)"]
        A1[Buka Web & Login] --> A2[Dashboard Turnamen]
        A2 --> A3[Buat Turnamen Baru]
        A3 --> A4["Isi Judul, Tanggal & Pilih Peserta"]
        A4 --> A5["Tambah Match Bebas / Auto-Generate Jadwal (Opsional)"]
        A5 --> A6[Input Skor Tiap Match]
        A6 --> A7[Klasemen & Rekap Bulanan Update Otomatis]
        A7 --> A8{Semua Match Selesai?}
        A8 -- Belum --> A6
        A8 -- Ya --> A9[Tandai Turnamen Selesai & Share Link]
    end

    subgraph Public["Alur Teman / Penonton (Tanpa Login)"]
        P1[Buka Link dari Grup WA] --> P2[Lihat Klasemen & Hasil Match]
        P2 --> P3[Pindah ke Tab Rekap Bulanan]
        P3 --> P4[Pilih Bulan & Lihat Statistik Tongkrongan]
    end
```

---

## 6. Struktur Halaman (Next.js App Router)

| Route | Akses | Deskripsi |
| :--- | :--- | :--- |
| `/` | Publik (Admin dapat aksi ekstra) | Beranda: Highlight turnamen aktif/terbaru, ringkasan singkat rekap bulan berjalan, dan tombol cepat menuju daftar turnamen. |
| `/tournaments` | Publik | Daftar seluruh turnamen (diurutkan terbaru), filter berdasarkan bulan/status. Tombol **+ Buat Turnamen** muncul untuk Admin. |
| `/tournaments/new` | Admin Only | Form pembuatan turnamen baru (judul, tanggal, pilih/tambah peserta, dan opsi centang auto-generate jadwal awal). |
| `/tournaments/[id]` | Publik (Edit khusus Admin) | Halaman utama turnamen: Tab/bagian **Klasemen** & **Pertandingan**, tombol **Salin Link**, input skor cepat (Admin), tombol **Selesaikan Turnamen** (Admin). |
| `/recap` | Publik | Rekap Bulanan (mendukung query `?month=2026-12` agar link bulan tertentu mudah dibagikan). |
| `/players` | Publik (Kelola khusus Admin) | Daftar pemain terdaftar. Admin dapat tambah/edit/arsipkan pemain. |
| `/login` | Publik (Redirect jika sudah login) | Form login Email & Password untuk Admin. |

---

## 7. Desain UI & Visual Direction

**Tema terpilih: Modern Game HUD / Esports Dark Mode** — terinspirasi dari HUD eFootball & papan skor stadion modern. Dark mode pekat dengan aksen *neon lime*, bersih tapi tetap kerasa "mode game".

![Referensi UI — Modern Game HUD](docs/ui-reference-esports-hud.jpg)

### 7.1 Prinsip Desain
1. **Dark-first:** Aplikasi hanya menggunakan dark mode (nyaman dipakai malam hari saat mabar, layar HP tidak silau).
2. **Satu aksen utama:** Neon lime dipakai **hemat** — hanya untuk elemen terpenting (tab aktif, peringkat #1, poin, skor, tombol utama). Jangan sampai semua elemen menyala.
3. **Keterbacaan nomor satu:** Angka di tabel & skor selalu kontras tinggi dan sejajar (`tabular-nums`).
4. **Detail HUD secukupnya:** Sudut bingkai (*corner ticks*), titik status, dan garis aksen tipis sebagai dekorasi — tidak mengganggu konten.

### 7.2 Palet Warna (Design Tokens)

| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `bg` | `#080C14` | Background utama halaman (obsidian) |
| `surface` | `#111827` | Kartu, tabel, panel |
| `surface-2` | `#1A2232` | Header tabel, track segmented tabs, input |
| `border` | `#1F2937` | Garis pemisah & border kartu (1px) |
| `primary` | `#C6FF00` | Aksen utama neon lime: tab aktif, CTA, skor, poin #1 |
| `primary-fg` | `#0A0F05` | Teks di atas warna `primary` (tombol/pill skor) |
| `success` | `#22C55E` | Badge **LIVE / Berlangsung**, selisih gol positif |
| `danger` | `#EF4444` | Selisih gol negatif, aksi hapus |
| `warning` | `#FACC15` | Ikon trofi 🏆 juara |
| `text` | `#F9FAFB` | Teks utama |
| `text-muted` | `#9CA3AF` | Label kolom, subtitle, teks sekunder |

Tambahan efek: *glow* halus pada elemen `primary` (`box-shadow: 0 0 16px rgba(198,255,0,0.25)`) dan tekstur grid tipis di background (opacity ±4%).

### 7.3 Tipografi

| Peran | Font | Gaya |
| :--- | :--- | :--- |
| **Display** (logo, judul seksi, skor besar) | `Rajdhani` (alternatif: `Chakra Petch`) | Bold 700, UPPERCASE, letter-spacing sedikit lebar |
| **Body & Tabel** | `Inter` | Regular 400 / Semibold 600, angka pakai `tabular-nums` |

### 7.4 Komponen Utama

| Komponen | Spesifikasi |
| :--- | :--- |
| **Header** | Logo `KLASEMENKU` (display font) + badge `● LIVE` hijau (jika turnamen `ongoing`) + subtitle judul & tanggal + tombol ikon *share*. |
| **Segmented Tabs** | Track pill `surface-2`; tab aktif berlatar `primary` dengan teks `primary-fg`. Tab: `KLASEMEN`, `PERTANDINGAN`, `REKAP BULAN`. |
| **Kartu HUD** | Background `surface`, border 1px `border`, radius 12px, dengan *corner ticks* neon lime di 4 sudut untuk kartu utama (klasemen). |
| **Tabel Klasemen** | Header kolom `text-muted` uppercase kecil; baris peringkat #1 diberi tint lime tipis + *accent bar* kiri 3px `primary` + ikon trofi; nilai poin #1 berwarna `primary`. Baris lain dipisah garis `border`. |
| **Kartu Hasil Match** | Nama pemain kiri & kanan, skor di tengah dalam *pill* `primary` dengan teks `primary-fg` bold (display font). Match belum dimainkan menampilkan `VS` dengan pill outline. |
| **Tombol Utama (CTA)** | `+ INPUT SKOR` full-width, *sticky* di bawah layar, latar `primary`, sudut sedikit terpotong (*chamfered*) ala HUD. Konten halaman wajib diberi `padding-bottom` agar tidak tertutup tombol. |
| **Modal Input Skor** | *Bottom sheet* gelap; dua kolom pemain dengan angka skor besar (display font) dan tombol `−` / `+` ukuran minimal 48×48px. |
| **Badge Status** | `● LIVE` (hijau, `ongoing`) dan `SELESAI` (abu/outline, `completed`). |

### 7.5 Aturan Responsif & Aksesibilitas
- Didesain untuk lebar 360–430px, konten dibatasi `max-width: 480px` dan berada di tengah saat dibuka di desktop.
- Area sentuh minimal 44×44px; kontras teks utama terhadap background memenuhi WCAG AA.
- Animasi seperlunya (transisi tab & glow saat skor tersimpan), menghormati `prefers-reduced-motion`.

---

## 8. Arsitektur Teknis & Skema Database (Supabase)

### 8.1 Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS (mobile-first, dark mode only — design token sesuai bagian 7)
- **Font:** `next/font/google` — `Rajdhani` (display) + `Inter` (body)
- **Ikon:** `lucide-react`
- **Database & Auth:** Supabase (PostgreSQL + Supabase Auth + `@supabase/ssr`)
- **Validasi:** Zod (validasi input form & Server Actions)
- **Containerization:** Docker (multi-stage build dengan `output: "standalone"`) & Docker Compose
- **CI/CD:** GitHub Actions (lint, typecheck, build, push image ke GHCR, migrasi Supabase, dan opsional deploy SSH ke VPS)
- **Deployment:** Container (Docker / VPS / platform container) + Supabase Cloud (Free Tier)

### 8.2 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    players ||--o{ tournament_players : participates
    tournaments ||--o{ tournament_players : includes
    tournaments ||--o{ matches : contains
    players ||--o{ matches : home_player
    players ||--o{ matches : away_player

    players {
        uuid id PK
        text name UK
        text nickname
        boolean is_active
        timestamptz created_at
    }

    tournaments {
        uuid id PK
        text title
        date date
        text status
        uuid created_by
        timestamptz created_at
    }

    tournament_players {
        uuid tournament_id PK,FK
        uuid player_id PK,FK
    }

    matches {
        uuid id PK
        uuid tournament_id FK
        uuid home_player_id FK
        uuid away_player_id FK
        smallint home_score
        smallint away_score
        smallint round
        timestamptz played_at
        timestamptz created_at
    }
```

### 8.3 Detail Aturan Database & Keamanan (RLS)
1. **Constraint Penting:**
   - `matches`: `CHECK (home_player_id <> away_player_id)` agar pemain tidak bertanding melawan dirinya sendiri.
   - `matches`: `CHECK (home_score >= 0 AND away_score >= 0)` jika skor tidak null.
   - `tournaments`: `CHECK (status IN ('ongoing', 'completed'))`.
   - `matches.round`: opsional (`NULL` untuk match manual/bebas, atau terisi angka putaran jika berasal dari auto-generate).
   - `ON DELETE CASCADE` dari `tournaments` ke `tournament_players` dan `matches`.
2. **Row Level Security (RLS):**
   - Aktifkan RLS pada semua tabel (`players`, `tournaments`, `tournament_players`, `matches`).
   - Policy `SELECT`: `USING (true)` — semua pengunjung (anon & authenticated) dapat membaca data klasemen dan rekap.
   - Policy `INSERT`, `UPDATE`, `DELETE`: `auth.role() = 'authenticated'` — hanya Admin yang sudah login dapat mengubah data.
   - Nonaktifkan *Allow new users to sign up* di pengaturan Supabase Auth setelah akun Admin dibuat, sehingga tidak ada orang luar yang bisa mendaftar menjadi Admin.
3. **Prinsip Perhitungan Klasemen:**
   - Klasemen turnamen dan rekap bulanan **dihitung dari data `matches`** (baik via helper TypeScript yang teruji maupun SQL view/function), bukan disimpan sebagai kolom poin terpisah. Ini mencegah inkonsistensi data saat Admin mengoreksi skor.
4. **Migrasi Database:**
   - Seluruh perubahan skema disimpan terversi di `supabase/migrations/` (dimulai dari `20261219000000_init.sql`) dan didorong ke Supabase Cloud melalui Supabase CLI (`supabase db push`) atau otomatis oleh GitHub Actions.

### 8.4 Containerization (Docker) & CI/CD (GitHub Actions)

1. **Docker Setup (`Dockerfile`, `.dockerignore`, `docker-compose.yml`):**
   - Menggunakan *multi-stage build* Node.js Alpine (`deps` → `builder` → `runner`) dengan Next.js `output: "standalone"` agar ukuran image minimal dan berjalan dengan user non-root (`nextjs`).
   - Variabel `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dikirim via Docker `ARG` saat build.
   - Dilengkapi `HEALTHCHECK` menuju endpoint `GET /api/health`.
   - Menjalankan lokal dengan Docker: `docker compose --env-file .env.local up --build -d`.

2. **GitHub Actions Pipeline (`.github/workflows/ci-cd.yml`):**
   - **`quality` (Push & PR ke `main`):** `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build`.
   - **`docker` (setelah `quality`):** Validasi build image pada PR; otomatis build & push image (`latest` + short SHA) ke GitHub Container Registry (`ghcr.io`) saat merge/push ke `main`.
   - **`migrate` (Push ke `main`):** Otomatis menjalankan `supabase link` & `supabase db push --remote` untuk menerapkan file migrasi di `supabase/migrations/`.
   - **`deploy` (Opsional, Push ke `main`):** Aktif jika repository variable `DEPLOY_ENABLED=true`; melakukan `docker pull` dan restart container di server/VPS via SSH.

3. **Konfigurasi GitHub Repository (Variables & Secrets):**
   - **Variables:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`, serta opsional `DEPLOY_ENABLED` & `APP_PORT`.
   - **Secrets:** `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, serta opsional `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `GHCR_PULL_TOKEN` (jika `DEPLOY_ENABLED=true`).
   - *Catatan Keamanan:* Password database dan token **tidak pernah** disimpan di repositori Git atau dokumen publik (hanya di `.env.local` lokal yang ter-ignore dan GitHub Secrets).

---

## 9. Kebutuhan Non-Fungsional (Non-Functional Requirements)

- **Mobile-First UX:** Seluruh fitur inti (terutama input skor & melihat tabel klasemen) harus nyaman digunakan dengan satu tangan di layar HP (360px–430px) tanpa layout pecah.
- **Kecepatan Interaksi:** Input skor langsung memperbarui klasemen di layar secara cepat (via Next.js Server Actions + `revalidatePath`).
- **Keandalan Data:** Menghapus atau menonaktifkan pemain dari daftar aktif tidak boleh merusak histori klasemen atau rekap bulan sebelumnya.
- **Portabel & Hemat Biaya:** Berjalan konsisten di lokal maupun server lewat Docker container, memanfaatkan Free Tier Supabase Cloud dan GitHub Actions/GHCR.

---

## 10. Metrik Keberhasilan (Success Metrics)

Karena ini aplikasi komunitas/rumahan, keberhasilan diukur dari kemudahan pakai di dunia nyata:
1. **Setup Turnamen Cepat:** Membuat turnamen baru (termasuk memilih peserta & generate jadwal) selesai dalam **< 45 detik**.
2. **Input Skor Instan:** Memasukkan skor 1 pertandingan selesai dalam **< 5 detik** lewat HP.
3. **Adopsi Rutin:** 100% sesi mabar PES di rumah terekap setiap bulan dan link rekap rutin dibagikan ke grup WA tanpa perlu rekap manual di catatan/Excel.

---

## 11. Rencana Pengembangan (Milestones)

| Fase | Fokus Pekerjaan | Output |
| :--- | :--- | :--- |
| **Fase 1: Fondasi** | Init Next.js + Tailwind + Supabase, setup design token & font tema HUD, setup tabel SQL & RLS (`supabase/migrations/`), setup Docker + GitHub Actions CI/CD, halaman `/login` & helper auth. | Project siap jalan di lokal/Docker, CI/CD aktif, terhubung Supabase, Admin bisa login/logout. |
| **Fase 2: Pemain & Turnamen** | CRUD Master Pemain, form Buat Turnamen, tambah match bebas + tombol opsional *auto-generate round-robin*, daftar turnamen. | Admin bisa bikin turnamen & atur match secara bebas atau otomatis. |
| **Fase 3: Skor & Klasemen** | UI input/edit skor mobile-friendly, mesin kalkulasi klasemen + tie-breaker, status selesai turnamen, tombol copy link. | Turnamen berjalan penuh & klasemen bisa dilihat publik. |
| **Fase 4: Rekap Bulanan & Polish** | Halaman `/recap` dengan filter bulan/tahun, kartu highlight statistik, optimasi tampilan HP, deploy container production via CI/CD. | MVP v1.0 siap dipakai mabar! |
