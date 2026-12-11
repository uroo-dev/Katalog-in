# ASSUMPTIONS.md — Katalogin

Dokumen ini mencatat seluruh keputusan implementasi untuk bagian PRD yang bersifat terbuka atau memerlukan interpretasi teknis sederhana sesuai Bagian 0 PRD.

## 1. Keputusan Stack & Infrastruktur (Bagian 9 & 17)
1. **Stack**: Next.js (App Router) + React + TypeScript + Tailwind CSS v4 + Prisma ORM + PostgreSQL (`SELECT ... FOR UPDATE`).
2. **Nama produk**: Menggunakan nama kerja `Katalogin`.
3. **Model harga & kepemilikan**: Gratis tanpa paywall, 1 akun owner mengelola 1 toko aktif di dashboard MVP (sesuai Bagian 5 Non-goals).
4. **Pembayaran MVP**: Transfer bank manual dan/atau upload gambar QRIS statis; belum ada integrasi payment gateway atau ongkir API.

## 2. Keputusan Data & Logika Bisnis (M0 & M1)
1. **Produk tanpa varian (`F-C3`, `F-C4`, Bagian 10 & 11)**:
   - Setiap produk selalu memiliki minimal 1 baris di tabel `variants`. Jika penjual memilih "Produk tanpa varian", sistem otomatis membuat/menyinkronkan satu varian default bernama `"Standar"` dengan `price: null` (memakai `base_price` produk) dan `stock` sesuai input penjual (`0+` atau `null` untuk tanpa batas).
   - Alasan: menjaga `SELECT ... FOR UPDATE`, pengurangan stok, dan snapshot `order_items.variant_id` konsisten tanpa percabangan logika dua tabel stok.
2. **Slug toko & Redirect 301 (`F-A3`)**:
   - Daftar `RESERVED_SLUGS`: `admin`, `login`, `register`, `onboarding`, `api`, `dashboard`, `o`, `s`, `uploads`, `privacy`, `privasi`, `terms`, `health`, `_next`, `favicon.ico`, `robots.txt`, `sitemap.xml`.
   - Saat penjual mengubah slug toko, slug lama dicatat pada tabel `store_slug_redirects` (`old_slug` unik global) dan slug baru dicek tidak bentrok dengan `stores.slug` maupun `store_slug_redirects.old_slug` milik toko lain. Jika toko yang sama kembali memakai slug lamanya sendiri, entri redirect lama tersebut dihapus agar tidak terjadi redirect loop.
   - Halaman `/s/[slug]` dan `/s/[slug]/p/[productSlug]` memeriksa `store_slug_redirects` bila `slug` tidak ada di `stores`, lalu mengembalikan HTTP `301` (`permanentRedirect` via Route Handler/Next.js atau middleware) ke slug terbaru.
3. **Foto produk & upload lokal (`F-C2`)**:
   - File upload maksimal `2 MB` (divalidasi berdasarkan ukuran byte + magic header JPEG/PNG/WebP/GIF), dikonversi ke WebP dengan `width <= 1200` (`withoutEnlargement: true`) menggunakan `sharp`.
   - File disimpan di `./storage/uploads/{storeId}/{uuid}.webp` dan disajikan melalui `/api/uploads/[...path]` agar file baru langsung terbaca di mode dev maupun production build (`next start`).
   - Jika produk belum memiliki foto atau sedang dalam seed demo tanpa upload eksternal, disediakan aset gambar lokal WebP yang digenerate oleh `prisma/seed.ts` serta fallback PNG dinamis di `/api/og-fallback` agar preview `og:image` dan UI tidak pernah broken.
   - Untuk pengembangan dan pengujian lokal tanpa Docker daemon aktif, PostgreSQL dapat dijalankan lokal via `initdb`/`postgres` menggunakan Unix domain socket (`.pgsock`) atau TCP `127.0.0.1:5432` sebagaimana dicontohkan di `.env.example`.
   - **Font lokal (`NF-2`, deterministik)**: `Plus Jakarta Sans` dan `JetBrains Mono` di-self-host lewat `@fontsource-variable` + `next/font/local` agar build dan render halaman publik tidak bergantung pada koneksi ke Google Fonts eksternal.
   - **Redirect slug lama (`F-A3`)**: Pada halaman Next.js App Router (`/s/[slug]` dan `/s/[slug]/p/[productSlug]`), `permanentRedirect()` memicu redirect permanen standar App Router (HTTP `308`), sedangkan endpoint API publik `/api/public/stores/[slug]` mengembalikan HTTP `301` secara eksplisit.
4. **Keranjang `localStorage` & validasi harga (`F-D1`, `F-D3`, `AC-8`)**:
   - Key `localStorage`: `katalogin_cart_${storeId}`.
   - Setiap item menyimpan `variantId`, `qty`, `expectedUnitPrice`, `productName`, dan `variantName` saat ditambahkan.
   - Saat drawer keranjang dibuka dan saat submit checkout dimulai, client mengirimkan daftar item beserta `expectedUnitPrice` ke server. Jika harga efektif varian berubah di server atau item nonaktif/habis, endpoint mengembalikan detail selisih (`PRICE_CHANGED`, `ITEM_UNAVAILABLE`, `INSUFFICIENT_STOCK`) dan UI menampilkan ringkasan perubahan serta meminta konfirmasi pembeli sebelum mengirim checkout final (`AC-8`).
5. **Kode order & privasi `/o/{kode}` (`F-E2`, `F-E5`, `NF-6`)**:
   - `orders.code` menggunakan 10 karakter acak uppercase alfanumerik aman (tanpa karakter ambigu `0/O/I/1`) yang dijamin unik secara global.
   - Untuk memenuhi `NF-6` (data pribadi pembeli seperti alamat lengkap dan nomor WA utuh hanya terlihat oleh penjual terkait), halaman publik `/o/{kode}` menampilkan nama panggilan/inisial atau nomor WA termasking (`62812****89`), sementara detail item, nominal, instruksi pembayaran toko, status order, dan tombol `"Kirim ulang ke WA"` ditampilkan penuh. Detail pembeli utuh disediakan pada API/halaman dashboard terautentikasi penjual pemilik toko (`AC-6`).
6. **Status order awal di M1 & State Machine (Bagian 12)**:
   - Status di database memakai nilai persis Bagian 12: `"menunggu"`, `"diproses"`, `"lunas"`, `"dikirim"`, `"selesai"`, `"dibatalkan"`, `"kadaluarsa"`.
   - Order baru selalu dimulai pada `"menunggu"` dengan `expires_at = created_at + store.order_expiry_hours` (default `24` jam) dan entri pertama di `order_status_logs` (`from_status: null`, `to_status: "menunggu"`, `actor_type: "system"`).
   - Manajemen perubahan status penuh & scheduler kadaluarsa 5 menit berada di **M2** sesuai Bagian 15 PRD; di **M1**, API/akses detail order milik penjual tetap menerapkan isolasi tenant ketat (`AC-6`: 403/404 jika penjual A mengakses order toko B).
7. **Urutan Lock Anti-Deadlock (`AC-1`, Bagian 11)**:
   - Pada transaksi checkout, daftar `variantId` diurutkan secara leksikografis menaik sebelum menjalankan `SELECT ... FOR UPDATE` untuk mencegah deadlock saat dua pembeli memesan kombinasi varian berbeda secara bersamaan.
8. **Format Uang & Waktu (`NF-3`, `NF-7`)**:
   - Seluruh harga disimpan sebagai integer Rupiah, diformat tanpa desimal sebagai `Rp25.000` (pemisah ribuan titik `.`, tanpa spasi setelah `Rp` sesuai contoh PRD `Rp25.000`), dan tanggal/jam ditampilkan dalam zona waktu `Asia/Jakarta` (WIB).
9. **Keamanan & Validasi URL (`F-B2`, `NF-5`)**:
   - Semua link pada `store_links` hanya menerima skema `http://` atau `https://` (untuk jenis `wa`, boleh juga dikonversi ke `https://wa.me/...` jika penjual memasukkan nomor HP). Skema `javascript:` atau `data:` ditolak di server.
   - Proteksi CSRF pada endpoint mutasi dashboard dilakukan dengan kombinasi cookie `httpOnly; SameSite=Lax` dan verifikasi header `Origin` / `Host` pada mutasi.
10. **QR Generator & Metode Pembayaran (`F-G1`, `F-E5`, Bagian 5 Non-goals)**:
    - Penjual dapat meng-generate QR Code link toko (`/s/{slug}`) maupun QR kustom (PNG/SVG) di dashboard.
    - `stores.payment_info` mendukung multi rekening/e-wallet (`accounts: [{ id, bank, accountNo, accountName }]`), kode string QRIS statis (`qrisCode` yang otomatis dirender menjadi gambar QR Code dan bisa disalin), upload gambar QRIS statis (`qrisPath`), serta catatan pembayaran (`note`), tetap menjaga kompatibilitas mundur dengan format lama (`bank`, `account_no`, `account_name`, `qris_path`).
    - Seluruh nomor rekening dan kode QRIS memiliki tombol salin 1-klik yang aman pada konteks HTTP LAN maupun HTTPS (`copyTextSafely`). Tetap menggunakan QRIS statis/transfer manual tanpa payment gateway sesuai Bagian 5 PRD.
11. **Sistem Template Toko & Converter HTML (`Tampilan`, `NF-5`, `NF-8`)**:
    - Konfigurasi template toko disimpan pada `stores.theme_config` (`Json?`) menggunakan skema **Katalogin Template JSON v1** (`version: 1`, `presetId`, `name`, `tokens`, `customCss`, `htmlLayout`).
    - Tersedia 4 preset bawaan (`clean-emerald` / Minimalis Segar, `warm-cafe` / Kedai & Kuliner, `midnight-studio` / Gelap Modern, `soft-boutique` / Butik & Hampers) yang mengatur CSS variables (`--surface`, `--surface-elevated`, `--surface-muted`, `--border-subtle`, `--text-primary`, `--text-muted`, `--accent`, `--accent-ink`), `cardRadius`, `linkStyle`, `catalogLayout`, dan `heroAlign`. Halaman produk `/s/[slug]/p/[productSlug]` ikut mengikuti `tokens` tema toko.
    - Fitur converter (`POST /api/dashboard/template/convert`) menerima HTML/CSS mentah, mengekstrak token warna & `border-radius`, men-scope blok `<style>` secara ketat di bawah `.katalogin-tpl-root` (membuang `@import`, `url()`, `expression()`, dan `position`), serta membersihkan HTML menggunakan `sanitize-html` (membuang `<script>`, event inline `on*`, dan `javascript:`).
    - Placeholder skalar aman (`{{store.name}}`, `{{store.bio}}`, `{{store.status}}`, `{{store.openHours}}`, `{{store.slug}}`, `{{store.logo}}`) di-escape sebelum render, sedangkan slot interaktif (`{{links}}`, `{{catalog}}`, `{{payment}}` atau komentar `<!-- LINKS -->`, `<!-- CATALOG -->`, `<!-- PAYMENT -->`) dirender sebagai komponen React interaktif sehingga fitur keranjang `localStorage`, validasi stok server, dan checkout WhatsApp tetap berfungsi penuh. Jika salah satu slot interaktif hilang saat konversi atau `buildTemplateSegments`, sistem otomatis menambahkannya.
10. **QR Generator & Metode Pembayaran (`F-G1`, `F-E5`, Bagian 5 Non-goals)**:
    - Penjual dapat meng-generate QR Code link toko (`/s/{slug}`) maupun QR kustom (PNG/SVG) di dashboard.
    - `stores.payment_info` mendukung multi rekening/e-wallet (`accounts: [{ id, bank, accountNo, accountName }]`), kode string QRIS statis (`qrisCode` yang otomatis dirender menjadi gambar QR Code dan bisa disalin), upload gambar QRIS statis (`qrisPath`), serta catatan pembayaran (`note`), tetap menjaga kompatibilitas mundur dengan format lama (`bank`, `account_no`, `account_name`, `qris_path`).
    - Seluruh nomor rekening dan kode QRIS memiliki tombol salin 1-klik yang aman pada konteks HTTP LAN maupun HTTPS (`copyTextSafely`). Tetap menggunakan QRIS statis/transfer manual tanpa payment gateway sesuai Bagian 5 PRD.
11. **Sistem Template Toko & Converter HTML (`Tampilan`, `NF-5`, `NF-8`)**:
    - Konfigurasi template toko disimpan pada `stores.theme_config` (`Json?`) menggunakan skema **Katalogin Template JSON v1** (`version: 1`, `presetId`, `name`, `tokens`, `customCss`, `htmlLayout`).
    - Tersedia 4 preset bawaan (`clean-emerald` / Minimalis Segar, `warm-cafe` / Kedai & Kuliner, `midnight-studio` / Gelap Modern, `soft-boutique` / Butik & Hampers) yang mengatur CSS variables (`--surface`, `--surface-elevated`, `--surface-muted`, `--border-subtle`, `--text-primary`, `--text-muted`, `--accent`, `--accent-ink`), `cardRadius`, `linkStyle`, `catalogLayout`, dan `heroAlign`. Halaman produk `/s/[slug]/p/[productSlug]` ikut mengikuti `tokens` tema toko.
    - Fitur converter (`POST /api/dashboard/template/convert`) menerima HTML/CSS mentah, mengekstrak token warna & `border-radius`, men-scope blok `<style>` secara ketat di bawah `.katalogin-tpl-root` (membuang `@import`, `url()`, `expression()`, dan `position`), serta membersihkan HTML menggunakan `sanitize-html` (membuang `<script>`, event inline `on*`, dan `javascript:`).
    - Placeholder skalar aman (`{{store.name}}`, `{{store.bio}}`, `{{store.status}}`, `{{store.openHours}}`, `{{store.slug}}`, `{{store.logo}}`) di-escape sebelum render, sedangkan slot interaktif (`{{links}}`, `{{catalog}}`, `{{payment}}` atau komentar `<!-- LINKS -->`, `<!-- CATALOG -->`, `<!-- PAYMENT -->`) dirender sebagai komponen React interaktif sehingga fitur keranjang `localStorage`, validasi stok server, dan checkout WhatsApp tetap berfungsi penuh. Jika salah satu slot interaktif hilang saat konversi atau `buildTemplateSegments`, sistem otomatis menambahkannya.
