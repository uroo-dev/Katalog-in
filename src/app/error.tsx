"use client";

import { useEffect } from "react";
import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error boundary:", error);
  }, [error]);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--surface)] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400">
          <WarningCircle size={26} weight="duotone" />
        </div>
        <h1 className="mt-4 text-lg font-bold">Terjadi Kendala Saat Memuat Halaman</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Silakan muat ulang halaman ini atau kembali ke beranda.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
            Kode referensi: {error.digest}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="h-10 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] px-5 text-sm font-semibold hover:bg-[var(--surface-muted)]"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
