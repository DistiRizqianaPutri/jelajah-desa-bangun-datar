# GeoLangkah — Jelajah Desa Bangun Datar

Aplikasi web *mobile-first* untuk belajar keliling & luas persegi panjang dan trapesium bagi siswa SMP.
Dirancang dengan *Cognitive Load Theory*; tugas mata kuliah Algoritma & Pemrograman (tahap Development, ADDIE).

## Menjalankan

Prasyarat: Node.js ≥ 20.

```bash
npm install
npm run dev      # server pengembangan (http://localhost:5173)
npm test         # tes Vitest
npm run build    # build produksi ke dist/
npm run lint     # oxlint
```

> **Windows:** bila `npm test` gagal dengan *"Vitest failed to find the current suite"*, terminal dibuka dengan
> huruf drive kecil (`c:\…`). Jalankan `cd C:\proyek\geolangkah` (huruf besar) lalu ulangi.

Salin `.env.example` menjadi `.env` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (anon/publishable key).

## Supabase (sekali per proyek)

1. SQL Editor → jalankan isi [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
2. Authentication → Sign In / Providers → matikan *Allow new users to sign up*.
3. Akun siswa: Authentication → Users → *Add user* → email `s01@siswa.geolangkah.test`, kata sandi = PIN 6 angka,
   centang *Auto Confirm User*. Lalu di SQL Editor:
   `insert into students (id, code) select id, 'S01' from auth.users where email = 's01@siswa.geolangkah.test';`
4. Vercel → Settings → Environment Variables: tiga variabel `VITE_*` yang sama → *Redeploy*.

## Tutor AI

Dua pintu ke AI (**Groq**, paket gratis), keduanya lewat fungsi server `api/tutor.py` (inti `api/_shared/tutor_core.py`):

- **Tanya Tutor** — muncul di soal setelah petunjuk tingkat 2 dibuka; maks. 5 pertanyaan per soal.
- **🤖 Tanya AI (Asisten Belajar)** — tombol mengambang di kanan bawah Peta, Pertemuan, dan Hasil Pos
  (tidak di halaman masuk dan `/peneliti`). Membuka panel chat; mengirim `mode: "chat"`, konteks langkah
  yang sedang dikerjakan (tanpa jawaban kunci) atau mode umum di Peta/Hasil, dan ≤ 6 pesan terakhir.
  Maks. 20 pertanyaan per siswa per hari (hitungan di `localStorage`).

Aturan AI: mediator RMT sesuai fase (Kenali, Bangun, Latih), bahasa sederhana, ≤ 3 kalimat (tutor lama ≤ 2),
diakhiri pertanyaan pemantik, tidak pernah menyebut jawaban akhir, menolak sopan di luar materi. Bila siswa
sudah bertanya ≥ 2 kali di langkah yang sama atau petunjuk ≥ tingkat 2, bantuan menjadi langkah kecil yang lebih
konkret. Server memotong kalimat dan membuang balasan yang memuat angka jawaban akhir.

Nama dan kelas siswa tidak pernah dikirim ke AI. Tanpa kunci, atau bila batas gratis terlampaui (HTTP 429),
aplikasi tetap berjalan dan menampilkan pesan cadangan — tidak ada biaya.
Tes: `pytest analysis api/_shared` (Windows: `py -m pytest …`).

### Menyiapkan Groq (gratis, tanpa kartu kredit)

1. Daftar di <https://console.groq.com> → **API Keys** → *Create API Key* (diawali `gsk_`). Simpan, jangan dibagikan.
2. Buka **Models** di console, pilih model obrolan biasa (bukan *reasoning*), salin namanya persis.
   Cek batas gratisnya di **Settings → Limits**.
3. Vercel → Settings → Environment Variables: `GROQ_API_KEY` dan `GROQ_MODEL` (tanpa awalan `VITE_`) → *Redeploy*.
4. Uji: buka aplikasi, tekan **🤖 Tanya AI**, kirim pertanyaan. Bila muncul "Asisten sedang tidak bisa
   dihubungi", periksa kedua variabel di atas dan *log* fungsi `api/tutor` di Vercel.

## Dokumen

Rancangan lengkap ada di [`docs/`](docs/): PRD, RISET, DESIGN, KONTEN, ARSITEKTUR, ROADMAP.

## Keamanan

Rahasia (`GROQ_API_KEY`, Supabase `service_role`) hanya disimpan di pengaturan Vercel, tidak pernah di repo
dan tidak pernah berawalan `VITE_`. File `.env` diabaikan git.
