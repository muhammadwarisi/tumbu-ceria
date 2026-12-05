# Tumbuh Ceria — Platform Pemantauan Tumbuh Kembang Anak

Aplikasi web modern untuk pemantauan tumbuh kembang anak, pre-test perkembangan, materi edukasi orang tua, dan manajemen data anak berbasis Next.js dan PostgreSQL.

---

## Panduan Menjalankan Proyek (Local Development)

### 1. Prasyarat Sistem
- **Node.js**: Versi 18+ (Disarankan versi LTS 20+)
- **Package Manager**: **pnpm** (direkomendasikan) atau **npm**

---

### 2. Setup Environment Variables
Buat file bernama `.env` di folder root proyek (bisa disalin dari `.env.example`):

```bash
cp .env.example .env
```
*(Di Windows PowerShell: `Copy-Item .env.example .env`)*

Isi file `.env` dengan kredensial database PostgreSQL / Supabase Anda:
```env
# Koneksi pooler PostgreSQL (port 6543)
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connect_timeout=15"

# Koneksi langsung PostgreSQL (port 5432)
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# Kunci session JWT (string acak minimal 32 karakter)
AUTH_SECRET="tumbuh-ceria-dev-auth-secret-ganti-di-produksi-32+"
```

---

### 3. Instalasi Paket (Dependencies)
Jalankan salah satu perintah berikut:

**Menggunakan pnpm (Direkomendasikan):**
```bash
pnpm install
```

**Menggunakan npm:**
```bash
npm install
```

---

### 4. Sinkronisasi Database (Prisma)
Generate Prisma Client agar query database siap digunakan:
```bash
pnpm db:generate
# atau: npx prisma generate
```

*(Opsional)* Jika database Supabase baru dan tabel masih kosong:
```bash
# Buat tabel di database
pnpm db:push

# Isi data awal (admin default, konten artikel, soal pretest)
pnpm db:seed
```

---

### 5. Menjalankan Server Aplikasi
Jalankan dev server:

**Menggunakan pnpm:**
```bash
pnpm dev
```

**Menggunakan npm:**
```bash
npm run dev
```

Aplikasi siap diakses di browser:
👉 **http://localhost:3000**

---

### 6. Akun Login Bawaan
- **Admin**:
  - Username / Email: `admin321`
  - Password: `Password321`
- **Orang Tua**:
  - Silakan klik **"Daftar sebagai Orang Tua"** di form login untuk membuat akun mandiri.

---

### 7. Catatan Pemeliharaan
- Folder **`.next`** adalah cache build sementara. Sangat aman dihapus kapan saja jika mengalami glitch cache:
  ```powershell
  Remove-Item -Recurse -Force .next
  ```
- Sebelum dijadikan file `.zip`, pastikan folder `node_modules` dan `.next` diabaikan/dikecualikan agar ukuran zip tetap ringan.
