"use client";

import { useEffect, useState } from "react";
import { QrCode } from "@phosphor-icons/react";
import { QrCodeDisplay } from "@/components/common/QrCodeDisplay";
import { CopyButton } from "@/components/common/CopyButton";

export function StoreQrGeneratorCard({
  storeSlug,
  initialBaseUrl,
}: {
  storeSlug: string;
  initialBaseUrl: string;
}) {
  const [origin, setOrigin] = useState(initialBaseUrl);
  const [mode, setMode] = useState<"store" | "custom">("store");
  const [customText, setCustomText] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const storeUrl = `${origin}/s/${storeSlug}`;
  const activeValue = mode === "store" ? storeUrl : customText;

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <QrCode size={20} weight="duotone" />
          </div>
          <div>
            <h2 className="text-lg font-bold">QR Generator</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Buat QR Code link toko untuk stiker kemasan, meja kasir, atau tautan kustom.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("store")}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              mode === "store"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            QR Link Toko
          </button>
          <button
            type="button"
            onClick={() => setMode("custom")}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              mode === "custom"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            QR Kustom
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-7">
          {mode === "store" ? (
            <>
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                URL Halaman Toko Anda
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2.5">
                <span className="truncate font-mono text-xs sm:text-sm">{storeUrl}</span>
                <CopyButton value={storeUrl} label="Salin URL" />
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Pelanggan dapat memindai QR Code ini untuk langsung membuka bio link dan katalog
                toko Anda tanpa mengetik alamat URL.
              </p>
            </>
          ) : (
            <div className="space-y-2">
              <label htmlFor="custom-qr-input" className="block text-xs font-semibold">
                Teks, URL Promo, atau Kode QR
              </label>
              <textarea
                id="custom-qr-input"
                rows={4}
                maxLength={1500}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Tempel URL promo, tautan Google Maps, atau teks lainnya..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}
        </div>

        <div className="flex justify-center md:col-span-5">
          <QrCodeDisplay
            value={activeValue}
            size={180}
            alt={mode === "store" ? `QR Toko ${storeSlug}` : "QR Generator Kustom"}
            downloadFilename={
              mode === "store" ? `qr-toko-${storeSlug}.png` : "qr-katalogin.png"
            }
          />
        </div>
      </div>
    </section>
  );
}
