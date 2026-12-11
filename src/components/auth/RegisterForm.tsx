"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Storefront } from "@phosphor-icons/react";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal membuat akun");
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Koneksi bermasalah, silakan coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 sm:p-8">
      <Link href="/" className="inline-flex items-center gap-2 font-bold tracking-tight">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
          <Storefront size={18} weight="bold" />
        </span>
        <span>Katalogin</span>
      </Link>

      <h1 className="mt-5 text-2xl font-bold tracking-tight">Buat akun penjual</h1>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Siapkan toko link-in-bio dan katalog WhatsApp Anda dalam 5 menit.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium">
            Nama Lengkap
          </label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Rara Wijaya"
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="rara@dapurrara.id"
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="h-11 w-full rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-ink)] transition-transform active:scale-[0.98] hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {loading ? "Mendaftar..." : "Lanjut ke Setup Toko"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-[var(--accent)] hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
