import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  LinkSimple,
  Package,
  Storefront,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-[var(--surface)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
              <Storefront size={18} weight="bold" />
            </span>
            <span className="text-lg">Katalogin</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/s/kopi-senja"
              className="hidden text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] sm:inline-block"
            >
              Lihat Demo
            </Link>
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-transform active:scale-[0.98] hover:bg-[var(--accent-hover)]"
            >
              Buat Toko
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-12 lg:pt-16 lg:pb-24">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
              Untuk UMKM Instagram, TikTok, dan WhatsApp
            </p>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight leading-[1.15] sm:text-5xl">
              Satu Link Bio. Katalog Rapi. Order Terkunci via WhatsApp.
            </h1>
            <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-[var(--text-muted)]">
              Pembeli pilih produk, varian, dan jumlah dari link bio Anda. Stok langsung ditahan
              dan pesan WhatsApp terisi otomatis.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] transition-transform active:scale-[0.98] hover:bg-[var(--accent-hover)]"
              >
                Buat Toko Gratis
                <ArrowRight size={18} weight="bold" />
              </Link>
              <Link
                href="/s/kopi-senja"
                className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                Lihat Demo Toko
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] font-bold">
                    KS
                  </div>
                  <div>
                    <p className="font-bold">Kopi Senja Nusantara</p>
                    <p className="font-mono text-xs text-[var(--text-muted)]">/s/kopi-senja</p>
                  </div>
                </div>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                  Buka
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <WhatsappLogo size={18} weight="duotone" className="text-[var(--accent)]" />
                    Chat Admin Reseller
                  </span>
                  <ArrowRight size={14} className="text-[var(--text-muted)]" />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <LinkSimple size={18} weight="duotone" className="text-[var(--accent)]" />
                    Lokasi Kedai Kemang
                  </span>
                  <ArrowRight size={14} className="text-[var(--text-muted)]" />
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">Es Kopi Susu Aren</p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">Varian: Botol 1L / 250ml</p>
                    <p className="mt-1.5 font-mono text-sm font-bold text-[var(--accent)]">Rp58.000</p>
                  </div>
                  <span className="rounded-lg bg-amber-500/15 px-2 py-1 font-mono text-xs font-medium text-amber-700 dark:text-amber-300">
                    Sisa 3
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--accent-ink)]">
                <span>2 item · Rp116.000</span>
                <span>Checkout WA</span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Kenapa bukan bio link biasa?
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm text-[var(--text-muted)]">
              Linktree hanya mengarahkan tautan keluar. Katalogin menyelesaikan alur jualan
              sampai stok aman dan format order rapi.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6">
                <h3 className="text-base font-bold">Bio Link Biasa</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)]">
                  <li>- Hanya daftar tautan sosial dan marketplace</li>
                  <li>- Pembeli tanya harga dan stok satu per satu di chat</li>
                  <li>- Rawan overselling saat dua pembeli pesan bersamaan</li>
                  <li>- Penjual catat order manual dari riwayat chat</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-6">
                <h3 className="text-base font-bold text-[var(--text-primary)]">Katalogin</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-primary)]">
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    Bio link, katalog, varian, dan keranjang dalam satu halaman
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    Stok dikunci otomatis saat checkout dengan transaksi database
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    Pesan WhatsApp terisi item, varian, total, dan kode order
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    Halaman status order /o/kode tanpa pembeli perlu login
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Siap jualan dalam 3 langkah</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6">
              <Storefront size={24} weight="duotone" className="text-[var(--accent)]" />
              <h3 className="mt-3 font-bold">Buat toko dan slug</h3>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Daftar dengan email, isi nama toko, pilih slug unik, dan masukkan nomor WhatsApp aktif.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6">
              <Package size={24} weight="duotone" className="text-[var(--accent)]" />
              <h3 className="mt-3 font-bold">Susun link dan katalog</h3>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Tambahkan maksimal 10 link bio, foto produk WebP otomatis, varian, serta batas stok.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6">
              <WhatsappLogo size={24} weight="duotone" className="text-[var(--accent)]" />
              <h3 className="mt-3 font-bold">Terima order terstruktur</h3>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Pasang tautan di bio Instagram atau TikTok. Order langsung masuk lengkap dengan kode
                status.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-sm text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Katalogin - Link-in-Bio dan Micro-Catalog untuk UMKM</p>
          <div className="flex items-center gap-4">
            <Link href="/s/kopi-senja" className="hover:text-[var(--text-primary)]">
              Demo Toko
            </Link>
            <Link href="/privasi" className="hover:text-[var(--text-primary)]">
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
