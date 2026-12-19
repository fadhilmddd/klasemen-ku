# Product Requirements Document (PRD) — Klasemenku v3.0 (Phase 3)

| Metadata | Detail |
| :--- | :--- |
| **Nama Produk** | **Klasemenku** |
| **Versi Dokumen** | v3.0 — Format Turnamen: Grup & Knockout (Sistem Gugur sampai Final) |
| **Tanggal** | 20 Desember 2026 |
| **Referensi Sebelumnya** | [PRD.md](PRD.md) (v1.0) · [PRD-v2.md](PRD-v2.md) (v2.0) |
| **Tech Stack** | Next.js (App Router, TypeScript) + Supabase (PostgreSQL, Auth & RLS) + Tailwind CSS + Cloudflare Workers |

---

## 1. Ringkasan Perubahan v3.0

Pada v1–v2, semua turnamen hanya mendukung format **Grup (Liga)**. Di **v3.0**, pengguna bisa memilih format turnamen sesuai suasana mabar PES di rumah:
1. **Grup (Liga):** Klasemen poin 3/1/0 seperti biasa.
2. **Knockout (Sistem Gugur):** Langsung bracket sistem gugur sampai Final (dengan opsi acak bracket, BYE otomatis, dan adu penalti).

---

## 2. Ruang Lingkup v3.0

### 2.1 In-Scope (v3.0)
1. **Pemilihan Format saat Buat Turnamen (`/tournaments/new`):**
   - `group`: Format Grup (Liga) murni.
   - `knockout`: Format Sistem Gugur langsung (minimal 2 pemain, maksimal 16 pemain).
   - Untuk mode `knockout`, tersedia tombol **Acak Urutan (Shuffle)** sebelum mulai agar bagan adil dan seru.
2. **Sistem Bracket Knockout Otomatis:**
   - Mendukung jumlah peserta bebas (2–16 pemain). Jika jumlah peserta bukan pangkat 2 (misal 3, 5, 6, 7 pemain), sistem otomatis memberikan **BYE** pada slot teratas sehingga pemain tersebut langsung lolos ke ronde berikutnya.
   - Penamaan ronde otomatis: **16 Besar** → **Perempat Final** → **Semifinal** → **Final**.
   - **Auto-Advance:** Begitu skor pemenang disimpan di satu match, pemenang otomatis masuk ke slot match ronde berikutnya.
   - Jika skor match sebelumnya diedit dan pemenangnya berubah, slot ronde berikutnya ikut diperbarui (selama match ronde berikutnya belum dimainkan).
3. **Skor & Adu Penalti (Khusus Knockout):**
   - Pada match knockout (`stage = 'knockout'`), hasil tidak boleh berakhir seri.
   - Jika skor normal seri (misal `2 - 2`), modal input skor otomatis memunculkan input **Skor Adu Penalti** (`home_penalties` vs `away_penalties`, wajib berbeda).
   - Kartu match menampilkan skor penalti dengan rapi, misal: `2 - 2 (Pen 4 - 3)`.
4. **Tampilan Bracket Ramah HP (Modern Game HUD):**
   - **Mode Ronde (Default HP):** Stepper / tab per ronde (*Perempat Final / Semifinal / Final*) yang besar dan nyaman ditekan satu tangan.
   - **Mode Bagan (Bracket Tree):** Tampilan pohon bracket horizontal (*scroll* halus) untuk melihat alur turnamen secara utuh.
   - **Export PNG Bracket / Juara:** Tetap bisa export kartu gambar hasil Knockout & Juara 🏆 ke PNG untuk dibagikan ke grup WA.
5. **Integrasi Penuh dengan Rekap Bulanan & Profil Pemain:**
   - Juara turnamen (`🏆`) pada mode `knockout` ditentukan dari **pemenang Final**.
   - Semua pertandingan knockout ikut dihitung ke statistik **Rekap Bulanan** dan **Profil & Form 5 Match Pemain** (`/players/[id]`) — jika menang lewat adu penalti, dicatat sebagai `W` di form pemain.

### 2.2 Out-of-Scope (v3.1+)
- Mode Hybrid **Grup → Knockout** (fase grup lanjut Semifinal & Final).
- Perebutan Juara 3 (*Third Place Match*).
- Double Elimination (*Upper & Lower Bracket*).
- Knockout 2 Leg (Home & Away aggregate).

---

## 3. Perubahan Database & Migrasi Supabase (v2 → v3)

File migrasi baru: `supabase/migrations/20261220000000_v3_knockout_format.sql` *(100% aman untuk seluruh data v1 & v2)*.

### 3.1 Perubahan Tabel `tournaments`
- Tambah kolom:
  - `format text not null default 'group' check (format in ('group', 'knockout'))`
  - `knockout_size smallint check (knockout_size is null or knockout_size in (2, 4, 8, 16))`
- Semua turnamen lama otomatis bernilai `format = 'group'`.

### 3.2 Perubahan Tabel `matches`
- Tambah kolom:
  - `stage text not null default 'group' check (stage in ('group', 'knockout'))`
  - `home_penalties smallint check (home_penalties is null or home_penalties >= 0)`
  - `away_penalties smallint check (away_penalties is null or away_penalties >= 0)`
  - `bracket_position smallint check (bracket_position is null or bracket_position > 0)` *(urutan match dalam satu ronde knockout)*
  - `next_match_id uuid references public.matches (id) on delete set null`
  - `next_match_slot text check (next_match_slot is null or next_match_slot in ('home', 'away'))`
- Ubah kolom `home_player_id` & `away_player_id` menjadi **nullable** khusus untuk slot bracket ronde lanjutan (`stage = 'knockout'`) yang masih menunggu pemenang (`TBD`), dengan constraint:
  - Jika `stage = 'group'`, keduanya tetap wajib terisi (`NOT NULL`).
  - Jika keduanya terisi, tetap wajib `home_player_id <> away_player_id`.
  - Skor penalti wajib berpasangan dan tidak boleh seri (`home_penalties <> away_penalties`) bila diisi.
- Index tambahan: `matches_stage_round_idx on public.matches (tournament_id, stage, round, bracket_position)`.

---

## 4. Alur Pengguna (User Flow)

```mermaid
flowchart TD
    A[Buat Turnamen Baru] --> B{Pilih Format}
    B -- Grup --> C[Main Fase Grup & Klasemen]
    C --> D[Selesai / Juara = #1 Klasemen]
    B -- Knockout --> E[Acak Urutan / Shuffle & Generate Bracket + BYE]
    E --> F[Input Skor + Adu Penalti jika Seri]
    F --> G[Pemenang Otomatis Naik ke Ronde Berikutnya]
    G --> H{Final Selesai?}
    H -- Belum --> F
    H -- Ya --> I[Juara Turnamen 🏆 + Export PNG + Update Rekap & Profil]
```

---

## 5. Rencana Pengembangan v3.0 (Milestones)

Semua pengerjaan dilakukan di branch **`dev`**, diverifikasi lokal + server DEV (`https://dev.klasemenku.workers.dev`), dan hanya naik ke PROD (`https://app.klasemenku.workers.dev`) setelah persetujuan.

| Fase | Fokus Pekerjaan | Output |
| :--- | :--- | :--- |
| **v3.0 — Fase 1: Skema & Mesin Bracket** | Migrasi SQL (`format`, `stage`, penalti, relasi `next_match_id`), generator bracket (2–16 pemain + BYE), helper penentu pemenang & juara. | Fondasi DB & logika bracket siap & teruji. |
| **v3.0 — Fase 2: Buat Turnamen & Server Actions** | Pilihan 2 format (`Grup` / `Knockout`) di `/tournaments/new`, shuffle peserta, auto-advance pemenang saat simpan skor + adu penalti. | User bisa buat turnamen Grup atau Knockout sampai Final. |
| **v3.0 — Fase 3: UI Bracket HUD & Export PNG** | Halaman detail Knockout (tampilan per ronde + pohon bracket horizontal), modal input skor + adu penalti, Export PNG Knockout, integrasi Rekap Bulanan & Profil Pemain. | Pengalaman lengkap Grup & Knockout sampai Final ramah HP. |
| **v3.0 — Fase 4: Verifikasi & Rilis** | Tes lokal (`lint`, `typecheck`, `build`), tes di DEV, lalu merge ke `main` setelah disetujui. | Klasemenku v3.0 live di PROD! |
