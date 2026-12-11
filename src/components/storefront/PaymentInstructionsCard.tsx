"use client";

import { Bank, QrCode } from "@phosphor-icons/react";
import type { StorePaymentInfo } from "@/lib/payment";
import { CopyButton } from "@/components/common/CopyButton";
import { QrCodeDisplay } from "@/components/common/QrCodeDisplay";

export function PaymentInstructionsCard({
  storeName,
  payment,
}: {
  storeName: string;
  payment: StorePaymentInfo;
}) {
  const hasAnyMethod =
    payment.accounts.length > 0 || Boolean(payment.qrisCode) || Boolean(payment.qrisPath);

  return (
    <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold">
        <Bank size={18} className="text-[var(--accent)]" />
        Metode &amp; Instruksi Pembayaran
      </h2>

      {!hasAnyMethod ? (
        <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
          Silakan konfirmasi metode transfer atau QRIS langsung melalui chat WhatsApp dengan{" "}
          {storeName}.
        </p>
      ) : (
        <div className="mt-3 space-y-3 text-sm">
          {payment.accounts.map((acc) => (
            <div
              key={acc.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  {acc.bank}
                </p>
                <p className="mt-0.5 truncate font-mono text-base font-bold">
                  {acc.accountNo}
                </p>
                {acc.accountName && (
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    a.n. {acc.accountName}
                  </p>
                )}
              </div>
              <CopyButton value={acc.accountNo} label="Salin" className="shrink-0" />
            </div>
          ))}

          {payment.qrisCode && (
            <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <QrCode size={15} />
                QRIS {storeName}
              </p>
              <QrCodeDisplay
                value={payment.qrisCode}
                size={210}
                alt={`QRIS ${storeName}`}
                downloadFilename={`qris-${storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`}
                showCopy
                copyLabel="Salin Kode QRIS"
              />
            </div>
          )}

          {payment.qrisPath && (
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <QrCode size={15} />
                Gambar QRIS Statis Toko
              </p>
              <img
                src={payment.qrisPath}
                alt={`QRIS ${storeName}`}
                className="mx-auto max-h-60 rounded-xl bg-white p-2 object-contain"
              />
            </div>
          )}

          {payment.note && (
            <p className="rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
              {payment.note}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
