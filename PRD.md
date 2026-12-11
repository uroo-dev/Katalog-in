# PRD: Katalogin (nama kerja)

**Link-in-bio + micro-catalog dengan checkout via WhatsApp**  
Versi 0.1 · 11 Desember 2026 · Pemilik: Uro · Status: disetujui untuk M0 & M1

---

## 0. Cara membaca dokumen ini (untuk AI agent)
- Dokumen ini adalah sumber kebenaran. Jika ada yang ambigu, pilih opsi paling sederhana, catat di `ASSUMPTIONS.md`, lalu lanjut.
- Jangan membangun fitur di luar Scope (bagian 15). Bagian Non-goals (bagian 5) tidak boleh masuk MVP.
- ID requirement: `F-xxx` (fungsional), `NF-xxx` (non-fungsional), `AC-xxx` (acceptance criteria). Fitur dianggap selesai hanya jika acceptance criteria-nya lulus.
- Kerjakan per milestone (bagian 15), berurutan.

## 1. Ringkasan
Katalogin adalah halaman bio link yang sekaligus berfungsi sebagai katalog produk, keranjang, dan checkout. Pembeli memesan, sistem mencatat order dan menahan stok, lalu pesan WhatsApp terisi otomatis dibuka untuk dikirim ke penjual. Penjual mengelola produk, varian, stok, dan order dari satu dashboard.

Target utama: UMKM kecil (1-3 orang) yang berjualan lewat Instagram, TikTok, dan WhatsApp.

## 2. Masalah
- Produk tersebar di feed, story, dan chat. Pembeli sulit menemukan harga dan ketersediaan.
- Order diproses manual: balas chat satu per satu, catat di buku atau spreadsheet, stok tidak sinkron sehingga sering terjadi overselling.
- Tools bio link seperti Linktree hanya berisi kumpulan tautan. Tidak ada katalog, keranjang, checkout, atau kontrol stok, dan tidak terhubung ke WhatsApp.
- Katalog bawaan WhatsApp Business hanya hidup di dalam aplikasi WA. Ia tidak menjadi halaman web untuk bio, tidak punya stok terpusat, dan tidak punya dashboard order.

## 3. Pengguna
- **Penjual (utama)**: pemilik UMKM yang mengelola toko dari HP, tidak punya tim IT, dan paham IG serta WA. Onboarding harus selesai di bawah 5 menit.
- **Pembeli**: datang dari link bio, membuka halaman di HP, dan memesan lewat WA. Tidak perlu membuat akun.

## 4. Tujuan dan metrik (MVP)
- Penjual menyelesaikan onboarding dan menambah produk pertama dalam 5 menit.
- Dari buka link sampai pesan WA terkirim: di bawah 60 detik.
- Overselling: nol.
- Persentase order yang dikonfirmasi penjual (bukan kadaluarsa) dipantau sebagai indikator kualitas.
- Target awal (contoh, sesuaikan): 50 toko aktif dalam 3 bulan pertama.

## 5. Non-goals (tidak masuk MVP)
- Pembayaran online via payment gateway. MVP hanya menampilkan instruksi transfer atau QRIS statis.
- Perhitungan dan integrasi ongkir. Ongkir dibicarakan via WA.
- Notifikasi WA otomatis lewat WhatsApp Business API.
- Login via OTP WA, multi-admin per toko, custom domain, paywall, review produk, marketplace antar toko, aplikasi mobile native.

## 6. Alur utama

### Alur pembeli:
1. Buka `/s/{slug}` dari link bio.
2. Lihat profil dan katalog, buka detail produk, pilih varian dan jumlah.
3. Tambah ke keranjang (keranjang terpisah per toko).
4. Checkout: isi nama, nomor WA, metode (ambil di tempat atau dikirim), alamat jika dikirim, dan catatan.
5. Sistem membuat order dan menahan stok. Browser membuka `wa.me` dengan pesan terisi.
6. Pembeli menekan kirim di WA. Status order bisa dilihat di `/o/{kode}`.

### Alur penjual:
1. Daftar, buat toko (nama, slug, nomor WA).
2. Tambah produk, varian, stok, dan foto.
3. Pasang link `/s/{slug}` di bio IG atau TikTok.
4. Order masuk ke dashboard. Penjual membuka chat pembeli dari dashboard, konfirmasi, lalu mengubah status.

## 7. Requirement fungsional

### Modul A: Akun dan onboarding
- **F-A1**: Daftar dan login dengan email dan password. (OTP WA ditunda ke P2.)
- **F-A2**: Onboarding 3 langkah: nama toko, slug, nomor WA penjual. Logo dan jam operasional opsional.
- **F-A3**: Slug unik global, hanya huruf kecil, angka, dan strip, panjang 3-30 karakter. Slug yang dipesan sistem (`admin`, `login`, `register`, `onboarding`, `api`, `dashboard`, `o`, `s`, `uploads`, dan lain-lain) ditolak. Jika slug diubah, slug lama redirect `301` ke slug baru.
- **F-A4**: Nomor WA dinormalisasi ke format `62xxxxxxxxxx` (`08` menjadi `628`, hapus spasi, tanda `+`, dan strip).

### Modul B: Halaman toko (bio link)
- **F-B1**: Halaman publik `/s/{slug}` menampilkan logo, nama, bio (maks. 160 karakter), daftar link, dan katalog.
- **F-B2**: Jenis link: WA, Instagram, TikTok, Shopee, Tokopedia, website, dan custom. Maks. 10 link.
- **F-B3**: Penjual bisa mengubah urutan, menyembunyikan, dan menghapus link.
- **F-B4**: Penjual bisa menutup toko sementara. Saat tutup, muncul banner `'Sedang tutup'`, tombol checkout nonaktif, dan katalog tetap terlihat.
- **F-B5**: Klik link dan kunjungan halaman dicatat sebagai event (lihat `F-H1`).

### Modul C: Katalog dan stok
- **F-C1**: CRUD produk: nama, deskripsi (teks biasa), harga dasar (integer rupiah), kategori, status aktif atau nonaktif, 1-5 foto.
- **F-C2**: Foto maks. 2 MB, dikompres ke WebP dengan lebar maks. 1200 px.
- **F-C3**: Produk bisa punya varian (misalnya ukuran dan warna). Setiap varian punya nama, harga opsional (menimpa harga dasar), dan stok.
- **F-C4**: Stok adalah integer 0 atau lebih, atau `null` untuk `'tanpa batas'` (jasa atau made-to-order).
- **F-C5**: Status stok di sisi pembeli: `'Tersedia'`, `'Sisa N'` (jika N 5 atau kurang), atau `'Habis'` (tombol tambah nonaktif).
- **F-C6**: Halaman kategori dengan filter, dan pencarian berdasarkan nama produk.
- **F-C7**: Halaman produk `/s/{slug}/p/{product-slug}`: galeri foto, harga, pilihan varian, jumlah, tombol `'Tambah ke keranjang'`, dan tombol `'Tanya via WA'` (pesan terisi tentang produk).
- **F-C8 (P1)**: Duplikasi produk.

### Modul D: Keranjang
- **F-D1**: Keranjang disimpan di `localStorage` browser, terpisah per toko. Tidak perlu login.
- **F-D2**: Keranjang menampilkan item, ubah jumlah, hapus item, subtotal, dan total.
- **F-D3**: Saat keranjang dibuka dan checkout dimulai, harga dan stok divalidasi ulang dari server. Jika berubah atau habis, tampilkan perbedaannya dan minta pembeli menyesuaikan.
- **F-D4**: Penjual bisa mengatur minimal total order (default `0`).

### Modul E: Checkout dan order via WA
- **F-E1**: Form checkout: nama (wajib), nomor WA (wajib, valid), metode (ambil di tempat atau dikirim), alamat (wajib jika dikirim), catatan (opsional, maks. 300 karakter).
- **F-E2**: Saat submit, server membuat order dalam satu transaksi database (bagian 11): validasi, kurangi stok, simpan order dan item dengan snapshot harga, buat kode order.
- **F-E3**: Submit membawa idempotency key dari client. Jika key sudah ada untuk toko yang sama, kembalikan order yang sudah ada.
- **F-E4**: Setelah order berhasil, client membuka `https://wa.me/{nomor_penjual}?text={pesan}`. Pesan berisi nama toko, item (nama, varian, jumlah, subtotal), total, nama pembeli, metode dan alamat, catatan, kode order, dan link status.
- **F-E5**: Halaman `/o/{kode}` menampilkan detail order, status, instruksi pembayaran (rekening atau QRIS dari pengaturan toko), dan tombol `'Kirim ulang ke WA'`.
- **F-E6**: Order menunggu yang tidak dikonfirmasi dalam batas waktu (default 24 jam, diatur 1-72 jam) otomatis menjadi kadaluarsa dan stoknya dikembalikan. Dijalankan scheduler setiap 5 menit.
- **F-E7**: Rate limit: maks. 5 order per nomor WA per 10 menit, dan maks. 10 request checkout per IP per menit.

> Catatan penting: `wa.me` hanya membuka chat dengan pesan yang sudah terisi, dan pembeli tetap harus menekan kirim. Karena itu order menunggu bisa tidak pernah sampai ke penjual, dan `F-E6` menangani kasus ini. Jangan mengasumsikan penjual pasti menerima pesan.

### Modul F: Dashboard order
- **F-F1**: Daftar order dengan filter status, pencarian (kode, nama, nomor WA), dan urutan tanggal.
- **F-F2**: Detail order: item, data pembeli, catatan, riwayat status. Tombol `'Chat pembeli'` membuka `wa.me` ke nomor pembeli.
- **F-F3**: Ubah status sesuai state machine (bagian 12). Setiap perubahan dicatat dengan waktu dan aktor.
- **F-F4**: Stok dikembalikan saat order dibatalkan atau kadaluarsa. Perubahan status lain tidak mengubah stok.
- **F-F5**: Tombol `'Salin pesan konfirmasi'` menyalin template yang bisa dikirim manual ke pembeli.
- **F-F6 (P1)**: Export daftar order ke CSV.

### Modul G: Pengaturan toko
- **F-G1**: Info rekening (bank, nomor, atas nama) dan/atau upload gambar QRIS statis. Ditampilkan di halaman status order.
- **F-G2**: Jam operasional dan status buka atau tutup.
- **F-G3**: Batas waktu kadaluarsa order (1-72 jam).
- **F-G4**: Judul dan deskripsi meta (SEO) untuk halaman toko.

### Modul H: Analitik sederhana
- **F-H1**: Event: `page_view`, `link_click`, `product_view`, `add_to_cart`, `checkout_start`, `wa_open`. Event tidak menyimpan data pribadi pembeli.
- **F-H2**: Dashboard menampilkan kunjungan 7 hari terakhir, klik per link, funnel (`add_to_cart`, `checkout_start`, `wa_open`), jumlah order per status, dan omzet dari order lunas atau selesai.

## 8. Requirement non-fungsional
- **NF-1**: Mobile-first. Layout harus benar pada lebar `360 px`.
- **NF-2**: LCP halaman publik di bawah `2,5` detik pada 4G yang di-throttle (Lighthouse mobile).
- **NF-3**: Bahasa Indonesia. Format rupiah (`Rp25.000`). Zona waktu `Asia/Jakarta` (WIB).
- **NF-4**: Isolasi data. Penjual hanya bisa mengakses data toko miliknya. Setiap query wajib memfilter `store_id` dari akun yang login.
- **NF-5**: Keamanan: validasi input di server, proteksi CSRF, output di-escape, password di-hash, rate limit pada endpoint publik.
- **NF-6**: Privasi: data pembeli (nama, nomor WA, alamat) hanya terlihat oleh penjual terkait. Sediakan kebijakan privasi singkat. Tinjau kepatuhan terhadap UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi sebelum produksi.
- **NF-7**: Uang disimpan sebagai integer rupiah. Jangan gunakan float untuk harga.
- **NF-8**: Halaman toko dan produk di-render di server agar bisa di-index dan menghasilkan preview yang baik saat dibagikan (Open Graph: judul, deskripsi, gambar).
- **NF-9**: Setiap perubahan status order dicatat di `order_status_logs`.

## 9. Stack (disetujui final)
- **Framework Fullstack**: Next.js (App Router) + React + TypeScript.
- **Database & ORM**: PostgreSQL + Prisma ORM (`@prisma/client`), dengan transaksi row-level locking (`SELECT ... FOR UPDATE` dan `FOR UPDATE SKIP LOCKED` via raw query di dalam `prisma.$transaction`).
- **Frontend**: React Server Components (SSR untuk SEO & Open Graph `NF-8`), Tailwind CSS v4, `@phosphor-icons/react`, serta komponen client interaktif ringan untuk keranjang, pilihan varian, dan onboarding.
- **Auth & Keamanan**: `bcryptjs` (hash password) + `jose` (signed JWT dalam `httpOnly` cookie), validasi `zod`, dan pengecekan Origin untuk proteksi CSRF.
- **Gambar**: `sharp` untuk kompresi server-side ke WebP lebar maks. 1200 px; disimpan di disk lokal `./storage/uploads` (disajikan aman via `/api/uploads/[...path]`) untuk MVP, siap dipindah ke S3-compatible object storage saat produksi.
- **Job Scheduler (M2)**: Worker Node.js + endpoint internal terproteksi `CRON_SECRET` untuk menjalankan job kadaluarsa order setiap 5 menit.
- **Alasan**: Server-rendered di Next.js App Router menjaga SEO dan Open Graph preview (`AC-5`, `NF-8`), TypeScript + Prisma + Zod menjamin keamanan tipe dan validasi, serta PostgreSQL menyediakan `SELECT ... FOR UPDATE` native (`AC-1`).

## 10. Model data
Kolom `created_at` dan `updated_at` hadir pada entitas utama.
- `users`: `id`, `name`, `email` (unik), `password`
- `stores`: `id`, `owner_id`, `name`, `slug` (unik), `wa_number`, `bio`, `logo_path`, `is_open`, `open_hours` (json), `order_expiry_hours` (default 24), `min_order` (default 0), `payment_info` (json: `bank`, `account_no`, `account_name`, `qris_path`), `meta_title`, `meta_description`
- `store_slug_redirects`: `id`, `store_id`, `old_slug` (unik) — mendukung redirect `301` pada `F-A3`
- `store_links`: `id`, `store_id`, `type`, `label`, `url`, `sort_order`, `is_visible`, `click_count`
- `categories`: `id`, `store_id`, `name`, `slug`, `sort_order`
- `products`: `id`, `store_id`, `category_id` (nullable), `name`, `slug`, `description`, `base_price` (integer), `is_active`. Unik `(store_id, slug)`.
- `product_images`: `id`, `product_id`, `path`, `sort_order`
- `variants`: `id`, `product_id`, `name` (misalnya `'M / Merah'`), `sku` (nullable), `price` (nullable), `stock` (nullable = tanpa batas), `is_active`
- `orders`: `id`, `store_id`, `code` (publik, acak, 10 karakter), `seq_no` (per toko), `buyer_name`, `buyer_wa`, `fulfillment` (`pickup` atau `delivery`), `address` (nullable), `note` (nullable), `subtotal`, `total`, `status`, `expires_at`, `idempotency_key`. Unik `(store_id, idempotency_key)`.
- `order_items`: `id`, `order_id`, `variant_id` (nullable jika varian dihapus), `product_name`, `variant_name`, `unit_price`, `qty`, `line_total`. Semua field nama dan harga adalah snapshot.
- `order_status_logs`: `id`, `order_id`, `from_status`, `to_status`, `actor_type` (`system` atau `user`), `actor_id` (nullable)
- `events`: `id`, `store_id`, `type`, `target_id` (nullable)

## 11. Logika kritis

### Pembuatan order (satu transaksi database):
1. Ambil varian yang diminta dengan lock baris (`SELECT ... FOR UPDATE`).
2. Pastikan setiap varian dan produknya aktif, dan produk milik toko yang sama. Jika tidak, batalkan dengan error.
3. Jika stok tidak `null` dan stok kurang dari `qty`, batalkan dengan HTTP `409` dan sebutkan item yang bermasalah.
4. `unit_price` = harga varian jika ada, jika tidak harga dasar produk.
5. Kurangi stok untuk item yang stoknya tidak `null`.
6. Simpan order (status `menunggu`, `expires_at` = sekarang + `order_expiry_hours`), `order_items`, dan `order_status_logs`.
7. Commit, lalu kembalikan kode order.

### Scheduler kadaluarsa (setiap 5 menit):
Ambil order berstatus `menunggu` dengan `expires_at` sudah lewat. Dalam transaksi, ubah status menjadi `kadaluarsa`, kembalikan stok, dan catat log. Pastikan dua worker tidak memproses order yang sama (gunakan lock `FOR UPDATE SKIP LOCKED` atau update bersyarat).

### Normalisasi nomor WA:
Hapus spasi, tanda `+`, dan strip. Jika diawali `0`, ganti dengan `62`. Validasi dengan regex `^62[0-9]{8,13}$`.

### Template pesan WA:
```text
Halo {nama_toko}, saya mau pesan:

1. {produk} ({varian}) x{qty} = Rp{subtotal}
2. ...

Total: Rp{total}
Nama: {buyer_name}
Pengambilan: {Ambil di tempat, atau Dikirim ke: alamat}
Catatan: {note}

Kode order: {code}
Status: {url_status}
```
Pesan di-URL-encode sebelum dimasukkan ke parameter `text`.

## 12. State machine order
- `menunggu` -> `diproses`, `dibatalkan`, `kadaluarsa` (oleh sistem)
- `diproses` -> `lunas`, `dibatalkan`
- `lunas` -> `dikirim`, `selesai`
- `dikirim` -> `selesai`
- `dibatalkan` dan `kadaluarsa` adalah status akhir.

Transisi di luar daftar ini ditolak. Stok dikembalikan hanya saat order masuk ke `dibatalkan` atau `kadaluarsa`.

## 13. Edge case
- Stok habis saat checkout: kembalikan `409`, tampilkan item bermasalah, perbarui keranjang.
- Harga berubah sejak masuk keranjang: tampilkan harga baru, minta konfirmasi pembeli sebelum order dibuat.
- Produk dihapus atau nonaktif setelah masuk keranjang: hapus dari keranjang dan beri tahu pembeli.
- Toko tutup saat checkout: tolak dengan pesan `'Toko sedang tutup'`.
- Double-click atau retry jaringan: idempotency key mencegah order ganda.
- Order berhasil dibuat tapi WA gagal terbuka: halaman status menampilkan tombol kirim ulang.
- Nomor WA pembeli salah: MVP hanya validasi format. Penjual menangani secara manual.
- Penjual mengubah harga setelah order dibuat: order tetap memakai snapshot.
- Upload foto gagal: tampilkan placeholder dan pesan error yang jelas.

## 14. Acceptance criteria utama
- **AC-1**: Varian stok 1, dua pembeli checkout bersamaan. Hanya satu order yang berhasil, yang lain mendapat `409`.
- **AC-2**: Order dibatalkan. Stok kembali sesuai qty item.
- **AC-3**: Order menunggu melewati batas waktu (uji dengan memajukan waktu). Status menjadi kadaluarsa dan stok kembali.
- **AC-4**: Link `wa.me` memakai nomor penjual format `62`. Pesan ter-encode dengan benar, baris baru dan emoji tampil utuh.
- **AC-5**: Link toko yang dibagikan menampilkan judul, deskripsi, dan gambar di preview.
- **AC-6**: Penjual A tidak bisa membuka order toko B (`403` atau `404`).
- **AC-7**: Halaman toko dengan 50 produk memenuhi `NF-2`.
- **AC-8**: Harga varian berubah di server. Checkout menampilkan perbedaan dan tidak membuat order sebelum pembeli konfirmasi.
- **AC-9**: Transisi status di luar state machine ditolak dan tidak mengubah stok.
- **AC-10**: Dua submit dengan idempotency key sama menghasilkan satu order.

## 15. Milestone dan scope
- **M0 (fondasi)**: setup project, auth, struktur folder, seed data, layout responsif.
- **M1 (MVP inti)**: onboarding toko, bio link, CRUD produk dan varian, stok, halaman toko dan produk, keranjang, checkout WA, halaman status order.
- **M2 (operasional)**: dashboard order, state machine, pengembalian stok, job kadaluarsa, pengaturan pembayaran dan toko.
- **M3 (pendukung)**: analitik sederhana, kategori dan pencarian, export CSV, duplikasi produk, rate limit dan hardening.
- **P2 (setelah validasi pengguna)**: notifikasi WA otomatis via WhatsApp Business API, OTP WA, paywall, custom domain, multi-admin, import CSV, ingatkan saat restock, ongkir.

**Definition of done per milestone**: semua AC terkait lulus, tidak ada error di console, layout benar di `360 px`, dan `ASSUMPTIONS.md` diperbarui.

## 16. Risiko
- Katalog WhatsApp Business bisa menggantikan sebagian penjual. Diferensiasi ada di halaman web publik, stok terpusat, dashboard order, dan analitik. Validasi dengan penjual sungguhan sebelum membangun lebih jauh.
- Otomatisasi terbatas karena `wa.me` butuh pembeli menekan kirim. Dimitigasi dengan kadaluarsa otomatis dan roadmap ke WhatsApp Business API.
- Overselling jika transaksi tidak tepat. Dimitigasi dengan lock dan `AC-1`.
- Kebocoran data pembeli. Dimitigasi dengan isolasi toko dan data minimal.
- Kompetitor lokal sudah ada (misalnya Lynk.id). Riset ulang fitur mereka sebelum launch.
- Penjual gaptek enggan setup. Dimitigasi dengan onboarding singkat, template produk, dan panduan video.

## 17. Pertanyaan terbuka (status keputusan awal)
1. Nama produk final: **Katalogin** (nama kerja sementara).
2. Stack final: **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + PostgreSQL**.
3. Model harga: gratis dulu (tanpa paywall di MVP sesuai Bagian 5).
4. Pembayaran MVP: transfer manual dan QRIS statis (sesuai Bagian 5).
5. Satu owner per toko untuk MVP (sesuai Bagian 5).
6. Segmen awal: UMKM kuliner/minuman dan fashion/craft untuk seed data demo.
