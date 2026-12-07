# Tumbuh Ceria — Platform Pemantauan Tumbuh Kembang Anak

Aplikasi web untuk pemantauan tumbuh kembang anak, pre-test perkembangan, materi edukasi orang tua, dan manajemen data anak berbasis Next.js, Prisma, dan PostgreSQL (Supabase).

---

## Prasyarat

- **Node.js 20.9+** (disarankan LTS terbaru)
- **npm** (proyek ini memakai `package-lock.json`)
- Database **Supabase PostgreSQL**
- Bucket **Supabase Storage** bernama `content` dengan akses **public** untuk gambar

---

## 1. Setup Environment

Salin template lalu isi nilainya:

```bash
cp .env.example .env
```

Variabel wajib:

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

Catatan:

- `DATABASE_URL` memakai transaction pooler port **6543** untuk runtime.
- `DIRECT_URL` memakai session pooler port **5432** untuk migrasi dan seed.
- `SUPABASE_SERVICE_ROLE_KEY` hanya untuk server. Jangan beri prefix `NEXT_PUBLIC_`.
- `AUTH_SECRET` wajib dan minimal 32 karakter saat production.

---

## 2. Install Dependencies

```bash
npm install
```

`postinstall` otomatis menjalankan `prisma generate`.

---

## 3. Migrasi Database

Untuk database baru atau production:

```bash
npm run db:deploy
```

Saat mengembangkan schema secara lokal:

```bash
npm run db:migrate
```

Cek status migrasi:

```bash
npm run db:status
```

Isi data awal (admin, artikel, pertanyaan pre-test):

```bash
npm run db:seed
```

Seed bersifat idempotent dan **tidak mereset password admin** yang sudah ada.

---

## 4. Menjalankan Aplikasi

```bash
npm run dev
```

Buka http://localhost:3000

---

## 5. Alur Media Konten

- **Gambar**: diunggah langsung dari browser ke Supabase Storage melalui signed upload URL. Buat bucket `content` di **Supabase Dashboard → Storage** dengan akses **Public**, allowed MIME `image/*`, dan batas 15 MB. Format yang didukung: JPG, PNG, WEBP, GIF, AVIF.
- **Video**: admin menempelkan link YouTube. Link disimpan dalam bentuk kanonik `https://www.youtube.com/watch?v=<ID>`.
- **Orang tua**: video diputar inline di halaman konten menggunakan embed YouTube; modal hanya menampilkan deskripsi dan pertanyaan.
- File video **tidak** disimpan di server atau Supabase Storage.

Migrasi media lama dari `public/uploads` atau data URL (disarankan sebelum deploy agar payload API tidak membesar):

```bash
# Lihat rencana tanpa mengubah data
npm run db:migrate-media

# Jalankan migrasi
npm run db:migrate-media -- --apply
```

---

## 6. Deploy ke Vercel

1. Push repository ke GitHub.
2. Import project di Vercel. Framework terdeteksi sebagai Next.js.
3. Tambahkan environment variables yang sama seperti `.env` (production):
   - `DATABASE_URL` (pooler 6543, `connection_limit=1`, `sslmode=require`)
   - `DIRECT_URL` (pooler 5432)
   - `AUTH_SECRET`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_STORAGE_BUCKET`
   - `SEED_ADMIN_EMAIL`
   - `SEED_ADMIN_PASSWORD`
4. Deploy. Build command memakai `npm run build` (menjalankan `prisma generate` lalu `next build`).
5. Jalankan migrasi dan seed ke database production dari mesin lokal/CI yang memiliki akses:

```bash
npm run db:deploy
npm run db:seed
```

Vercel tidak menjalankan migrasi database otomatis.

---

## 7. Scripts

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Generate Prisma Client + build Next.js |
| `npm start` | Jalankan hasil build |
| `npm run typecheck` | Cek TypeScript tanpa emit |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Buat/terapkan migrasi saat development |
| `npm run db:deploy` | Terapkan migrasi ke production |
| `npm run db:status` | Cek status migrasi |
| `npm run db:push` | Sinkronkan schema tanpa migrasi |
| `npm run db:seed` | Isi data awal |
| `npm run db:migrate-media` | Migrasi gambar lama ke Supabase Storage |

---

## 8. Troubleshooting

- **`P1000: Authentication failed`** — periksa ulang password dan connection string Supabase. Password yang salah atau sudah di-reset akan menghasilkan error ini.
- **`AUTH_SECRET wajib diisi di production`** — tambahkan `AUTH_SECRET` minimal 32 karakter di environment Vercel.
- **Upload gambar gagal** — pastikan bucket `content` sudah dibuat dan public, serta `SUPABASE_SERVICE_ROLE_KEY` benar.
- **Video tidak muncul** — pastikan link YouTube valid dan bukan playlist/channel.
- **Cache build bermasalah** — hapus folder `.next` lalu jalankan ulang.
