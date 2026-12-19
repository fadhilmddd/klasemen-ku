# Product Requirements Document (PRD) — Klasemenku v2.0

| Metadata | Detail |
| :--- | :--- |
| **Nama Produk** | **Klasemenku** |
| **Versi Dokumen** | v2.0 (Multi-User, Profil Pemain & Export Gambar) |
| **Tanggal** | 19 Desember 2026 |
| **Referensi v1** | [PRD.md](PRD.md) |
| **Tech Stack** | Next.js (App Router, TypeScript) + Supabase (PostgreSQL, Auth & RLS) + Tailwind CSS + Cloudflare Workers |

---

## 1. Ringkasan Perubahan v2.0

Pada v1.0, Klasemenku dirancang untuk satu Host (single-admin) dengan halaman klasemen yang terbuka untuk publik. Di **v2.0**, Klasemenku naik kelas menjadi aplikasi **multi-user privat** agar siapa saja bisa mendaftar dan mencatat turnamen PES tongkrongan masing-masing secara aman, ditambah fitur **Profil & Form Pemain** serta **Export Klasemen ke Gambar (PNG)** agar tetap mudah dibagikan ke grup WhatsApp.

### Tujuan Utama v2.0
1. **Privasi & Multi-User:** Setiap pengguna memiliki akun sendiri; daftar pemain, turnamen, skor, dan rekap bulanan sepenuhnya privat milik akun tersebut.
2. **Statistik Pemain Lebih Dalam:** Pemain bisa melihat performa personal, *form* 5 match terakhir, dan rekor *win streak*.
3. **Berbagi Lebih Praktis:** Karena halaman tidak lagi publik, hasil klasemen & rekap dibagikan lewat **gambar PNG siap kirim** ke grup WA / WA Story.

---

## 2. Ruang Lingkup v2.0

### 2.1 In-Scope (v2.0)
1. **Autentikasi Penuh (Register & Login) + Isolasi Data Per-User**
   - Halaman `/register` untuk pendaftaran akun baru (Email & Password).
   - Halaman `/login` untuk masuk.
   - Seluruh halaman aplikasi (`/`, `/tournaments`, `/tournaments/[id]`, `/recap`, `/players`, `/players/[id]`) **wajib login** — jika belum login, otomatis diarahkan ke `/login`.
   - Isolasi data ketat di level database (**Supabase RLS**): user hanya bisa membaca dan mengubah `players`, `tournaments`, `tournament_players`, dan `matches` miliknya sendiri.
2. **Profil & Form Pemain (`/players/[id]`)**
   - Halaman detail untuk setiap pemain (bisa diakses dengan klik nama pemain di halaman `/players`, tabel klasemen turnamen, atau rekap bulanan).
   - Menampilkan ringkasan statistik sepanjang masa: total turnamen, jumlah juara (🏆), total main, menang-seri-kalah, *win rate (%)*, total gol masuk & kebobolan, rata-rata gol per match.
   - **Form 5 Match Terakhir:** badge visual `W` (hijau), `D` (abu/kuning), `L` (merah) dari 5 pertandingan terakhir yang dimainkan.
   - **Rekor Streak:** *win streak* aktif & *win streak* terpanjang sepanjang masa.
   - **Riwayat Pertandingan Terakhir:** daftar 10–20 match terakhir pemain tersebut beserta skor & nama turnamennya.
3. **Export Gambar (PNG) Bergaya Modern Game HUD**
   - Tombol **"Export Gambar"** di:
     - Halaman Detail Turnamen (`/tournaments/[id]`): menghasilkan kartu klasemen grup + judul & tanggal turnamen + highlight Juara 🏆 (jika selesai).
     - Halaman Rekap Bulanan (`/recap`): menghasilkan kartu ringkasan bulanan (Top 5 klasemen + 4 highlight: Pemain Terbaik, Juara Terbanyak, Top Skor, Lumbung Gol).
   - Format output: **PNG resolusi tinggi** (rasio ramah layar HP / WA Story 9:16 atau 4:5), langsung terunduh ke perangkat (plus dukungan *Web Share API* di HP jika tersedia).

### 2.2 Out-of-Scope (Rencana v2.1+)
- Link berbagi *read-only* privat per turnamen menggunakan token acak (`share_token`).
- Kolaborasi multi-admin dalam satu grup/tongkrongan (undang teman ikut input skor).
- Format fase *knockout* (semifinal/final & adu penalti) dan catatan klub PES.
- Fitur *Head-to-Head* khusus antar dua pemain.

---

## 3. Spesifikasi Fitur Detail

### 3.1 Autentikasi & Privasi Data (Multi-User)
- **Register (`/register`):**
  - Input: Email, Password (min. 6 karakter), Konfirmasi Password.
  - Menggunakan `supabase.auth.signUp()`.
  - Pengaturan Supabase Auth: aktifkan kembali **Allow new users to sign up**. *(Untuk kemudahan langsung pakai, email confirmation bisa diatur sesuai preferensi di Supabase Dashboard.)*
- **Proteksi Rute (`src/proxy.ts`):**
  - Rute publik hanya: `/login`, `/register`, `/api/health`.
  - Semua rute lain memeriksa sesi user; jika tidak ada sesi valid, redirect ke `/login?next=<pathname>`.
  - User yang sudah login dan membuka `/login` atau `/register` otomatis diarahkan ke `/`.
- **Navigasi Header:**
  - Hapus tombol *Share Link* publik di header turnamen/rekap (diganti dengan tombol **Export Gambar**).
  - Tampilkan email/nama singkat user yang sedang login + tombol **Keluar**.

### 3.2 Profil & Form Pemain (`/players/[id]`)
- **Header Profil:**
  - Avatar inisial bergaya HUD, Nama lengkap, Panggilan (jika ada), status Aktif/Arsip.
- **Kartu Form & Streak:**
  - **5 Match Terakhir:** deretan 5 kotak/pill (`W` hijau, `D` abu, `L` merah) diurutkan dari lama ke terbaru (paling kanan = match terakhir).
  - **Current Streak** & **Best Win Streak**.
- **Statistik Keseluruhan (Grid Kartu HUD):**
  - Total Main, Menang–Seri–Kalah, Win Rate (%), Total Trofi Juara (🏆), Gol Masuk / Kebobolan (rata-rata per match).
- **Riwayat Pertandingan:**
  - Daftar match yang pernah dimainkan (tanggal/turnamen, lawan, skor, hasil `W/D/L`), klik menuju detail turnamen.

### 3.3 Export Gambar (PNG)
- **Implementasi Teknis:**
  - Menggunakan render kartu khusus bergaya **Modern Game HUD** (`#080C14`, sudut neon lime `#C6FF00`, font `Rajdhani` & `Inter`) ke PNG di sisi klien (misal via `html-to-image` atau Canvas API) agar **tidak membebani CPU Cloudflare Workers** dan berjalan instan di HP.
- **Nama File Otomatis:**
  - Turnamen: `klasemen-<slug-judul>-<tanggal>.png`
  - Rekap Bulanan: `rekap-<YYYY-MM>.png`
- **Alur UX:**
  - Tap tombol **Export PNG** → loading singkat (< 1 detik) → otomatis download (atau buka *share sheet* native di HP yang mendukung `navigator.share({ files })`).

---

## 4. Perubahan Database & Migrasi Supabase (v1 → v2)

Perubahan skema akan dibuat sebagai file migrasi baru di `supabase/migrations/` (**tidak mengedit** migrasi v1):

### 4.1 Perubahan Tabel
1. **`players`:**
   - Tambah kolom `owner_id uuid not null references auth.users(id) on delete cascade default auth.uid()`.
   - Ubah unique index nama pemain dari global `lower(trim(name))` menjadi per-user: `unique (owner_id, lower(trim(name)))` agar user berbeda bisa memiliki pemain dengan nama sama (misal `"Budi"`).
2. **`tournaments`:**
   - Kolom `created_by` dijadikan `not null` (sebagai pemilik turnamen, default `auth.uid()`).
   - Tambah index `tournaments_owner_date_idx on public.tournaments (created_by, date desc)`.
3. **Backfill Data v1 (Aman tanpa hapus data lama):**
   - Migrasi SQL akan mengisi `owner_id` pada data `players` v1 (dan `created_by` jika ada yang null) dengan ID akun Admin v1 yang sudah ada di `auth.users`, sehingga seluruh histori mabar v1 tetap aman dan otomatis menjadi milik akun utama.

### 4.2 Pembaruan Row Level Security (RLS)
- Hapus seluruh policy `select_public` (`to anon`).
- Cabut hak `select` untuk role `anon` pada seluruh tabel (`players`, `tournaments`, `tournament_players`, `matches`).
- Terapkan policy ketat hanya untuk `authenticated`:
  - `players`: `owner_id = auth.uid()`
  - `tournaments`: `created_by = auth.uid()`
  - `tournament_players`: hanya jika `tournaments.created_by = auth.uid()`
  - `matches`: hanya jika `tournaments.created_by = auth.uid()`

---

## 5. Rencana Pengembangan v2.0 (Milestones)

Semua pengembangan dilakukan di branch **`dev`** dan diverifikasi di server DEV (`klasemenku-dev.fadhilmunifff.workers.dev`) sebelum naik ke PROD (`main`) setelah persetujuan.

| Fase | Fokus Pekerjaan | Output |
| :--- | :--- | :--- |
| **v2.0 — Fase 1: Multi-User & RLS** | Migrasi SQL (`owner_id` + backfill + RLS ketat), halaman `/register`, proteksi semua rute di `proxy.ts`, update header user. | Setiap user bisa register/login & hanya melihat data turnamen miliknya sendiri. |
| **v2.0 — Fase 2: Profil & Form Pemain** | Query statistik per pemain, hitung form 5 match & win streak, halaman `/players/[id]`, link klik dari tabel klasemen & daftar pemain. | Klik nama pemain langsung membuka halaman profil & form lengkap. |
| **v2.0 — Fase 3: Export Gambar (PNG)** | Komponen kartu export HUD, tombol Export PNG di detail turnamen & rekap bulanan, dukungan download & share HP. | Klasemen & rekap bisa diunduh jadi gambar PNG rapi siap kirim ke grup WA. |
| **v2.0 — Fase 4: Verifikasi & Rilis** | Tes end-to-end dengan 2 akun berbeda di server DEV (pastikan data terisolasi 100%), lalu merge ke `main` setelah disetujui. | Klasemenku v2.0 live di PROD! |
