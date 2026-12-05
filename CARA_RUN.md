# Panduan Menjalankan Proyek Tumbuh Ceria

Dokumen ini berisi panduan langkah demi langkah untuk menjalankan aplikasi **Tumbuh Ceria** dari awal hingga berjalan normal di lingkungan lokal.

---

## 1. Prasyarat Sistem
Pastikan perangkat Anda sudah terpasang:
- **Node.js**: Versi 18 ke atas (disarankan Node.js 20+ atau 24)
- **Package Manager**: Disarankan menggunakan **pnpm** (karena proyek memakai `pnpm-lock.yaml`), namun **npm** tetap bisa digunakan.

---

## 2. Konfigurasi Environment (`.env`)
Aplikasi membutuhkan koneksi ke PostgreSQL (Supabase) dan kunci rahasia autentikasi.

1. Salin template `.env.example` menjadi `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
   *(atau buat file baru bernama `.env` di folder root proyek)*

2. Buka file `.env` dan sesuaikan nilainya:
   ```env
   # Koneksi PostgreSQL Supabase (Pooler port 6543 untuk Prisma ORM)
   DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connect_timeout=15"

   # Koneksi langsung PostgreSQL Supabase (Direct port 5432)
   DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

   # Kunci rahasia token session JWT (acak minimal 32 karakter)
   AUTH_SECRET="tumbuh-ceria-dev-auth-secret-ganti-di-produksi-32+"
   ```

---

## 3. Instalasi Dependencies

Jalankan perintah instalasi paket:

**Menggunakan pnpm (Direkomendasikan):**
```bash
pnpm install
```

*Atau jika menggunakan npm:*
```bash
npm install
```

---

## 4. Sinkronisasi Database & Prisma Client

Pastikan Prisma Client sudah di-generate sesuai schema proyek:

```bash
pnpm db:generate
# atau: npx prisma generate
```

*(Opsional)* Jika database Supabase masih baru/kosong, sinkronkan tabel dan isi data awal:
```bash
# Sinkronkan skema tabel ke database
pnpm db:push
# atau: npx prisma db push

# Isi data awal (Admin default, artikel awal, soal pretest)
pnpm db:seed
# atau: npx tsx prisma/seed.ts
```

---

## 5. Menjalankan Server Aplikasi (Dev Mode)

Mulai development server:

**Menggunakan pnpm:**
```bash
pnpm dev
```

*Atau jika menggunakan npm:*
```bash
npm run dev
```

Server akan aktif dan siap diakses di:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 6. Kredensial Login Default

Setelah aplikasi aktif, Anda dapat login dengan akun default:

### Akun Admin:
- **Username / Email**: `admin321`
- **Password**: `Password321`

### Akun Orang Tua:
- Dapat mendaftar langsung melalui menu **"Daftar sebagai Orang Tua"** di halaman login.

---

## 7. Troubleshooting / Perawatan Rutin

- **Error: `Environment variable not found: DATABASE_URL`**  
  Pastikan file `.env` sudah ada di root proyek dan memuat variabel `DATABASE_URL`.
- **Ingin membersihkan cache build / error stale UI?**  
  Folder `.next` aman dihapus kapan saja:
  ```powershell
  Remove-Item -Recurse -Force .next
  pnpm dev
  ```
- **Build untuk Production:**
  ```bash
  pnpm build
  pnpm start
  ```
