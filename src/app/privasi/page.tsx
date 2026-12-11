import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "@phosphor-icons/react/dist/ssr";

export const metadata = {
  title: "Kebijakan Privasi",
  description: "Kebijakan privasi dan perlindungan data pembeli dan penjual di Katalogin.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={16} weight="bold" />
        Kembali ke beranda
      </Link>

      <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <ShieldCheck size={22} weight="duotone" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Kebijakan Privasi Katalogin</h1>
            <p className="text-xs text-[var(--text-muted)]">Pembaruan terakhir: 11 Desember 2026</p>
          </div>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-muted)]">
          <section>
            <h2 className="font-semibold text-[var(--text-primary)]">1. Data yang Dikumpulkan</h2>
            <p className="mt-1">
              Pembeli tidak perlu membuat akun. Saat checkout, kami hanya mencatat nama, nomor
              WhatsApp, metode pengambilan, alamat pengiriman (jika memilih dikirim), serta catatan
              pesanan yang dibutuhkan untuk memproses transaksi Anda.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[var(--text-primary)]">2. Isolasi Akses Penjual</h2>
            <p className="mt-1">
              Data pesanan pembeli hanya dapat diakses oleh akun pemilik toko tujuan. Penjual lain
              tidak memiliki akses ke data pesanan atau informasi kontak pembeli dari toko berbeda.
              Halaman status order publik menampilkan informasi yang disamarkan.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[var(--text-primary)]">3. Keranjang Lokal</h2>
            <p className="mt-1">
              Data keranjang belanja disimpan secara lokal di browser Anda (localStorage) per
              masing-masing toko dan tidak dibagikan ke pihak ketiga.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[var(--text-primary)]">4. Kepatuhan Perlindungan Data</h2>
            <p className="mt-1">
              Pengelolaan data pribadi dalam platform ini dirancang selaras dengan prinsip
              minimalisasi data dan perlindungan hak subjek data sesuai ketentuan UU No. 27 Tahun
              2022 tentang Pelindungan Data Pribadi sebelum penggunaan komersial penuh.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
