<div align="center">

# Katalog-in (Katalogin)

**Link-in-Bio + Micro-Catalog dengan Kontrol Stok Real-Time & Checkout Otomatis via WhatsApp untuk UMKM.**

[![Next.js](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Row_Lock-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vitest](https://img.shields.io/badge/Vitest-Tested-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

</div>

---

## Kenapa Katalog-in?

UMKM di Instagram, TikTok, dan WhatsApp sering menghadapi tiga masalah klasik: katalog tersebar di feed/story, link bio biasa (seperti Linktree) tidak bisa dipakai memilih produk atau varian, dan pencatatan order manual rawan **overselling**.

**Katalog-in** menggabungkan halaman bio link publik (`/s/{slug}`), katalog produk bervarian dengan kontrol stok berbasis transaksi database (`SELECT ... FOR UPDATE`), keranjang lokal tanpa perlu login pembeli, serta pesan WhatsApp (`wa.me`) yang langsung terisi rapi beserta kode tracking order (`/o/{kode}`).

---

## Fitur Utama

### 1. Halaman Toko & Bio Link (`/s/{slug}`)
- Profil toko mobile-first (logo, bio maks. 160 karakter, status buka/tutup otomatis, dan jam operasional).
- Hingga **10 tautan bio** (WhatsApp, Instagram, TikTok, Shopee, Tokopedia, website, dan custom) dengan pengurutan dan visibilitas.
- Status **Toko Tutup Sementara**: menampilkan banner pemberitahuan dan menonaktifkan checkout, sementara katalog tetap dapat dilihat.
- SEO & Open Graph (`og:title`, `og:description`, `og:image`) yang dirender di server, plus redirect permanen saat slug toko berubah.

### 2. Katalog Produk, Varian & Anti-Overselling
- CRUD produk dan multi-varian dengan harga & stok independen (`0+` atau tanpa batas).
- Upload 1–5 foto per produk dengan validasi ukuran (maks. 2 MB), validasi magic bytes, serta konversi otomatis ke **WebP** (`width <= 1200px`) menggunakan `sharp`.
- **Checkout transaksional anti-overselling**: baris varian diurutkan leksikografis dan dikunci dengan `SELECT ... FOR UPDATE` dalam satu transaksi PostgreSQL, disertai `idempotency_key` untuk mencegah order ganda akibat double-click atau retry jaringan.

### 3. Keranjang, Checkout WA & Status Order (`/o/{kode}`)
- Keranjang tersimpan di `localStorage` terpisah per toko tanpa mewajibkan pembeli membuat akun.
- **Revalidasi harga & stok server** sebelum checkout final: jika harga varian berubah atau stok kurang, pembeli mendapat ringkasan selisih sebelum konfirmasi.
- Template pesan `wa.me` otomatis berisi daftar item, varian, subtotal, total, nama pembeli, metode ambil/kirim, catatan, kode order, dan tautan status.
- Halaman status order publik menampilkan item, status, tombol **Kirim Ulang ke WhatsApp Penjual**, serta masking privasi data pembeli.

### 4. QR Generator & Metode Pembayaran (Copyable + QRIS)
- **QR Generator** di dashboard untuk mengunduh QR Code link toko maupun QR custom dalam format PNG/SVG.
- Dukungan **multi rekening bank / e-wallet**, kode QRIS statis (otomatis dirender menjadi QR Code), gambar QRIS statis, dan catatan pembayaran — lengkap dengan tombol salin 1-klik yang kompatibel di HTTP LAN maupun HTTPS.

### 5. Kustomisasi Tampilan, Panduan Kode & Converter HTML (`/dashboard/template`)
- **4 Preset Tema Siap Pakai** (*Minimalis Segar*, *Kedai & Kuliner*, *Gelap Modern*, *Butik & Hampers*) + kustomisasi cepat warna, kelengkungan kartu, gaya tombol link, posisi header, dan layout katalog (`grid-2` atau `list`).
- **Converter HTML & CSS -> Kode Template**: tempel kode HTML + `<style>` Anda lalu konversi menjadi **Katalogin Template JSON v1**. CSS otomatis dibersihkan dan di-scope ke `.katalogin-tpl-root`, sementara HTML disanitasi (`sanitize-html`) dari `<script>`, inline handlers, dan URL berbahaya.
- Placeholder dinamis (`{{store.name}}`, `{{store.bio}}`, `{{store.status}}`, `{{links}}`, `{{catalog}}`, `{{payment}}`) memastikan fitur keranjang, stok, dan checkout WA tetap berjalan di atas desain custom Anda.

---

## Alur Checkout & Penahanan Stok

```mermaid
flowchart LR
    A["Pembeli buka /s/{slug}"] --> B["Pilih produk, varian & qty"]
    B --> C["Keranjang localStorage + Revalidasi harga/stok server"]
    C --> D["Submit Checkout + Idempotency Key"]
    D --> E["PostgreSQL Transaction: SELECT ... FOR UPDATE"]
    E -->|Stok cukup| F["Kurangi stok + Simpan Order & Snapshot Harga"]
    E -->|Stok habis| G["HTTP 409 Conflict + Update Keranjang"]
    F --> H["Buka wa.me terisi otomatis + Tracking /o/{kode}"]
```

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| Framework & UI | Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS v4 |
| Ikon & Font | `@phosphor-icons/react`, Plus Jakarta Sans & JetBrains Mono (`next/font/local`) |
| Database & ORM | PostgreSQL + Prisma ORM (`$transaction`, `SELECT ... FOR UPDATE`) |
| Autentikasi & Keamanan | `bcryptjs`, JWT `jose` (`httpOnly` cookie), Validasi Zod, CSRF Origin Check, `sanitize-html` |
| Media & QR | `sharp` (optimasi WebP), `qrcode` (PNG/SVG) |
| Testing | Vitest (unit, integrasi transaksi konkurensi, isolasi tenant, dan HTTP E2E) |

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 20+ dan npm
- PostgreSQL lokal (bisa langsung memakai skrip bawaan `npm run db:up` tanpa setup Docker tambahan, atau memakai `docker-compose.yml`)

### Langkah Instalasi

1. **Clone repositori & install dependensi**
   ```bash
   git clone https://github.com/uroo-dev/Katalog-in.git
   cd Katalog-in
   npm install
   ```

2. **Siapkan environment variable**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL`, `TEST_DATABASE_URL`, `AUTH_SECRET` (minimal 32 karakter acak), dan `NEXT_PUBLIC_APP_URL`.

3. **Jalankan database, migrasi schema, dan seed data demo**
   ```bash
   npm run db:up
   npx prisma migrate dev
   npm run db:seed
   ```

4. **Jalankan aplikasi**
   - Mode development (lokal):
     ```bash
     npm run dev
     ```
   - Mode development (bisa diakses perangkat lain di jaringan LAN):
     ```bash
     npm run dev:all
     ```
   - Mode production:
     ```bash
     npm run build
     npm run start:all
     ```

Buka `http://localhost:3000` (atau IP LAN port `3000` saat memakai `dev:all` / `start:all`).

---

## Akun Demo (Hasil `npm run db:seed`)

| Toko | Halaman Publik | Email Login (`/login`) | Password |
| :--- | :--- | :--- | :--- |
| **Kopi Senja** | `/s/kopi-senja` | `senja@katalogin.id` | `katalogin123` |
| **Dapur Rara** | `/s/dapur-rara` | `rara@katalogin.id` | `katalogin123` |

---

## Pengujian & Verifikasi

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

Pastikan database pengujian pada `TEST_DATABASE_URL` sudah termigrasi sebelum menjalankan `npm test` (`vitest run`), yang mencakup pengujian:
- Checkout bersamaan untuk stok terbatas (`AC-1`) & idempotency key (`AC-10`)
- Validasi perubahan harga server (`AC-8`) & isolasi data antar toko (`AC-6`)
- Sanitasi HTML/CSS template, generator QR & metode pembayaran, serta alur HTTP End-to-End penuh

---

## Dokumentasi Terkait
- [PRD.md](PRD.md) — Spesifikasi kebutuhan produk, model data, dan acceptance criteria.
- [ASSUMPTIONS.md](ASSUMPTIONS.md) — Catatan keputusan teknis dan asumsi implementasi.
