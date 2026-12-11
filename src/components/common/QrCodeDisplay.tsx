"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { DownloadSimple, QrCode } from "@phosphor-icons/react";
import { CopyButton } from "@/components/common/CopyButton";

export function QrCodeDisplay({
  value,
  size = 200,
  alt = "QR Code",
  downloadFilename = "qr-katalogin.png",
  showCopy = false,
  copyLabel = "Salin Kode",
}: {
  value: string;
  size?: number;
  alt?: string;
  downloadFilename?: string;
  showCopy?: boolean;
  copyLabel?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const trimmed = value.trim();
    if (!trimmed) {
      setDataUrl(null);
      setError(null);
      return;
    }

    QRCode.toDataURL(trimmed, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#18181b",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl(null);
          setError("Teks terlalu panjang untuk dibuat QR Code");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [value]);

  if (!value.trim()) {
    return (
      <div
        style={{ width: size, height: size }}
        className="mx-auto flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface)] p-4 text-center text-xs text-[var(--text-muted)]"
      >
        <QrCode size={28} />
        <span>Masukkan teks atau kode untuk membuat QR</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : dataUrl ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3">
          <img
            src={dataUrl}
            alt={alt}
            style={{ width: size, height: size }}
            className="block rounded-lg"
          />
        </div>
      ) : (
        <div
          style={{ width: size, height: size }}
          className="animate-pulse rounded-2xl bg-[var(--surface-muted)]"
        />
      )}

      <div className="flex flex-wrap items-center justify-center gap-2">
        {dataUrl && (
          <a
            href={dataUrl}
            download={downloadFilename}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
          >
            <DownloadSimple size={14} weight="bold" />
            Download QR
          </a>
        )}
        {showCopy && <CopyButton value={value} label={copyLabel} />}
      </div>
    </div>
  );
}
