"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bank,
  CheckCircle,
  Plus,
  QrCode,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import {
  isLikelyEmvQris,
  type BankAccountInfo,
  type StorePaymentInfo,
} from "@/lib/payment";
import { generateClientUuid } from "@/lib/client-utils";
import { QrCodeDisplay } from "@/components/common/QrCodeDisplay";

const QUICK_CHANNELS = ["BCA", "BRI", "Mandiri", "BNI", "GoPay", "DANA", "OVO", "ShopeePay"];

export function PaymentSettingsForm({
  initialPayment,
}: {
  initialPayment: StorePaymentInfo;
}) {
  const router = useRouter();
  const [accounts, setAccounts] = useState<BankAccountInfo[]>(initialPayment.accounts);
  const [qrisCode, setQrisCode] = useState(initialPayment.qrisCode ?? "");
  const [qrisPath, setQrisPath] = useState(initialPayment.qrisPath ?? "");
  const [note, setNote] = useState(initialPayment.note ?? "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function addAccount(presetBank = "") {
    setAccounts((prev) => [
      ...prev,
      {
        id: generateClientUuid(),
        bank: presetBank,
        accountNo: "",
        accountName: "",
      },
    ]);
  }

  function updateAccount(id: string, patch: Partial<BankAccountInfo>) {
    setAccounts((prev) => prev.map((acc) => (acc.id === id ? { ...acc, ...patch } : acc)));
  }

  function removeAccount(id: string) {
    setAccounts((prev) => prev.filter((acc) => acc.id !== id));
  }

  async function handleQrisUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran gambar QRIS maksimal 2 MB");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/dashboard/uploads", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Upload gambar QRIS gagal");
        return;
      }
      setQrisPath(json.data.path);
    } catch {
      setError("Gagal mengunggah gambar QRIS");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const cleanedAccounts = accounts
      .map((acc) => ({
        id: acc.id,
        bank: acc.bank.trim(),
        accountNo: acc.accountNo.trim(),
        accountName: acc.accountName.trim(),
      }))
      .filter((acc) => acc.bank || acc.accountNo || acc.accountName);

    for (const acc of cleanedAccounts) {
      if (!acc.bank || acc.accountNo.length < 3) {
        setError("Pastikan nama bank/e-wallet dan nomor rekening (min. 3 digit) terisi lengkap");
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentInfo: {
            accounts: cleanedAccounts,
            qrisCode: qrisCode.trim() || null,
            qrisPath: qrisPath.trim() || null,
            note: note.trim() || null,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal menyimpan metode pembayaran");
        return;
      }

      setAccounts(cleanedAccounts);
      setMessage("Metode pembayaran berhasil disimpan dan tampil di halaman order pembeli.");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat menyimpan metode pembayaran");
    } finally {
      setSaving(false);
    }
  }

  const trimmedQrisCode = qrisCode.trim();
  const validEmvHint = trimmedQrisCode ? isLikelyEmvQris(trimmedQrisCode) : false;

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:p-6"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Bank size={20} weight="duotone" />
        </div>
        <div>
          <h2 className="text-lg font-bold">Metode Pembayaran (Rekening &amp; QRIS)</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Nomor rekening, kode QRIS, dan gambar QRIS akan tampil di halaman status pesanan
            (/o/kode) dengan tombol salin instan.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}
      {message && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent)]">
          <CheckCircle size={18} weight="fill" />
          {message}
        </div>
      )}

      <div className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Nomor Rekening / E-Wallet</h3>
          <button
            type="button"
            onClick={() => addAccount("")}
            disabled={accounts.length >= 10}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-xs font-semibold hover:bg-[var(--surface-muted)] disabled:opacity-50"
          >
            <Plus size={14} weight="bold" />
            Tambah Rekening
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_CHANNELS.map((ch) => (
            <button
              key={ch}
              type="button"
              disabled={accounts.length >= 10}
              onClick={() => addAccount(ch)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              + {ch}
            </button>
          ))}
        </div>

        {accounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
            Belum ada rekening bank atau e-wallet. Klik tombol di atas untuk menambahkan.
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-medium">Bank / E-Wallet</label>
                  <input
                    type="text"
                    required
                    value={acc.bank}
                    onChange={(e) => updateAccount(acc.id, { bank: e.target.value })}
                    placeholder="BCA / DANA"
                    className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium">Nomor Rekening / HP</label>
                  <input
                    type="text"
                    required
                    value={acc.accountNo}
                    onChange={(e) => updateAccount(acc.id, { accountNo: e.target.value })}
                    placeholder="5420987612"
                    className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 font-mono text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium">Atas Nama</label>
                  <input
                    type="text"
                    value={acc.accountName}
                    onChange={(e) => updateAccount(acc.id, { accountName: e.target.value })}
                    placeholder="Nama Pemilik Rekening"
                    className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeAccount(acc.id)}
                    aria-label="Hapus rekening"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/30 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 border-t border-[var(--border-subtle)] pt-6">
        <div className="flex items-center gap-2">
          <QrCode size={18} className="text-[var(--accent)]" />
          <h3 className="text-sm font-bold">QRIS Statis (Kode QRIS atau Upload Gambar)</h3>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <div className="space-y-1.5">
              <label htmlFor="qris-code-input" className="block text-xs font-semibold">
                Kode String QRIS (Otomatis jadi QR Code)
              </label>
              <textarea
                id="qris-code-input"
                rows={3}
                maxLength={1500}
                value={qrisCode}
                onChange={(e) => setQrisCode(e.target.value)}
                placeholder="Tempel payload string QRIS (mis. 000201010211...)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
              {trimmedQrisCode && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  {validEmvHint
                    ? "Format payload EMVCo QRIS terdeteksi. QR otomatis dibuat di pratinjau."
                    : "Teks/kode akan digenerate sebagai QR Code dan dapat disalin pembeli."}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                Atau Upload Gambar QRIS Statis (Opsional, maks. 2 MB)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {qrisPath && (
                  <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
                    <img
                      src={qrisPath}
                      alt="Gambar QRIS Toko"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setQrisPath("")}
                      aria-label="Hapus gambar QRIS"
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <X size={11} weight="bold" />
                    </button>
                  </div>
                )}
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-xs font-semibold hover:bg-[var(--surface-muted)]">
                  <UploadSimple size={15} />
                  {uploading ? "Mengompres..." : qrisPath ? "Ganti Gambar QRIS" : "Upload Gambar QRIS"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    onChange={handleQrisUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center md:col-span-5">
            <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
              Pratinjau QR dari Kode QRIS
            </p>
            <QrCodeDisplay
              value={qrisCode}
              size={170}
              alt="Preview QRIS"
              downloadFilename="qris-toko.png"
              showCopy={Boolean(trimmedQrisCode)}
              copyLabel="Salin Kode QRIS"
            />
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-1.5">
        <label htmlFor="payment-note" className="block text-xs font-semibold">
          Catatan Pembayaran (Opsional)
        </label>
        <input
          id="payment-note"
          type="text"
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: Transfer sesuai total pesanan lalu kirim bukti ke WhatsApp kami."
          className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="submit"
          disabled={saving || uploading}
          className="h-11 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Metode Pembayaran"}
        </button>
      </div>
    </form>
  );
}
