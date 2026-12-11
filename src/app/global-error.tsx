"use client";

import { useEffect } from "react";

export default function RootGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root global error boundary:", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="flex min-h-[100dvh] items-center justify-center bg-[#faf9f7] px-4 text-[#18181b]">
        <div className="w-full max-w-md rounded-2xl border border-[#e5e2dc] bg-white p-6 text-center">
          <h1 className="text-lg font-bold">Terjadi Kendala Aplikasi</h1>
          <p className="mt-2 text-sm text-[#52525b]">
            Halaman tidak dapat ditampilkan. Pastikan database PostgreSQL aktif dan muat ulang
            halaman ini.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-5 h-10 rounded-xl bg-[#059669] px-5 text-sm font-semibold text-white hover:bg-[#047857]"
          >
            Muat Ulang
          </button>
        </div>
      </body>
    </html>
  );
}
