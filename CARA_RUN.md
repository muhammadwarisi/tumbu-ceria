# Panduan Menjalankan Proyek Tumbuh Ceria

Panduan langkah demi langkah menjalankan aplikasi di lingkungan lokal.

---

## 1. Prasyarat

- **Node.js 20.9+**
- **npm**
- Akun **Supabase** dengan database PostgreSQL
- Bucket **Supabase Storage** bernama `content` (public)

---

## 2. Konfigurasi Environment

Salin template:

```bash
cp .env.example .env
```

Di Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Isi `.env`:

```env
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require&connect_timeout=15"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?sslmode=require"
AUTH_SECRET="string-acak-minimal-32-karakter"
SUPABASE_URL="https://[PROJECT_REF].supabase.co"
SUPABASE_SERVICE_ROLE_KEY="[SERVICE_ROLE_KEY]"
SUPABASE_STORAGE_BUCKET="content"
SEED_ADMIN_EMAIL="admin321"
SEED_ADMIN_PASSWORD="password-admin-yang-kuat"
```

Jika muncul `P1000: Authentication failed`, periksa kembali password database Supabase. Password yang salah atau sudah di-reset akan menyebabkan error ini.

---

## 3. Install Dependencies

```bash
npm install
```

---

## 4. Siapkan Database

Terapkan migrasi:

```bash
npm run db:deploy
```

Untuk development yang sedang mengubah schema:

```bash
npm run db:migrate
```

Isi data awal:

```bash
npm run db:seed
```

Seed tidak mereset password admin yang sudah ada.

---

## 5. Jalankan Development Server

```bash
npm run dev
```

Buka http://localhost:3000

---

## 6. Akun Admin

Akun admin dibuat dari `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` saat menjalankan seed.

- **Username / Email**: sesuai `SEED_ADMIN_EMAIL` (default `admin321`)
- **Password**: sesuai `SEED_ADMIN_PASSWORD`

Orang tua dapat mendaftar sendiri melalui menu **Daftar sebagai Orang Tua**.

Ganti password default sebelum production.

---

## 7. Media Konten

- Buat bucket `content` di **Supabase Dashboard → Storage** dengan akses **Public**, allowed MIME `image/*`, dan batas 15 MB.
- **Gambar** diunggah ke Supabase Storage (bucket `content`) melalui signed upload URL.
- **Video** menggunakan link YouTube dan diputar inline di halaman konten.
- Format gambar: JPG, PNG, WEBP, GIF, AVIF. Maksimal 15 MB.
- Video tidak disimpan sebagai file.

Migrasi gambar lama:

```bash
npm run db:migrate-media
npm run db:migrate-media -- --apply
```

---

## 8. Build Production

```bash
npm run typecheck
npm run build
npm start
```

---

## 9. Troubleshooting

- **Environment variable not found: DATABASE_URL** — pastikan `.env` ada di root proyek.
- **AUTH_SECRET wajib diisi di production** — isi `AUTH_SECRET` minimal 32 karakter.
- **Upload gambar gagal** — pastikan bucket `content` public dan service role key benar.
- **Cache build bermasalah** — hapus `.next` lalu jalankan ulang.
- **Link YouTube ditolak** — gunakan link video (watch, youtu.be, shorts), bukan playlist atau channel.
