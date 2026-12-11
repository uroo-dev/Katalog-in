"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowSquareOut,
  Check,
  Copy,
  LinkSimple,
  Package,
  PaintBrush,
  Receipt,
  SignOut,
  SquaresFour,
  Storefront,
} from "@phosphor-icons/react";
import { copyTextSafely } from "@/lib/client-utils";

interface DashboardShellProps {
  store: {
    id: string;
    name: string;
    slug: string;
    isOpen: boolean;
  };
  userEmail: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Ringkasan", icon: SquaresFour },
  { href: "/dashboard/links", label: "Bio Link", icon: LinkSimple },
  { href: "/dashboard/products", label: "Produk", icon: Package },
  { href: "/dashboard/orders", label: "Order", icon: Receipt },
  { href: "/dashboard/template", label: "Tampilan", icon: PaintBrush },
];

export function DashboardShell({ store, userEmail, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  async function handleCopyStoreLink() {
    const url = `${window.location.origin}/s/${store.slug}`;
    const ok = await copyTextSafely(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--surface)] pb-20 md:pb-8">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]"
            >
              <Storefront size={18} weight="bold" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-bold">{store.name}</p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    store.isOpen
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "bg-red-500/15 text-red-600 dark:text-red-400"
                  }`}
                >
                  {store.isOpen ? "Buka" : "Tutup"}
                </span>
              </div>
              <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                /s/{store.slug}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyStoreLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-xs font-semibold hover:bg-[var(--surface-muted)]"
            >
              {copied ? <Check size={14} weight="bold" /> : <Copy size={14} />}
              <span className="hidden sm:inline">{copied ? "Tersalin" : "Salin Link"}</span>
            </button>
            <Link
              href={`/s/${store.slug}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <span>Toko</span>
              <ArrowSquareOut size={14} weight="bold" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={`Keluar (${userEmail})`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
            >
              <SignOut size={16} />
            </button>
          </div>
        </div>

        <nav className="hidden border-t border-[var(--border-subtle)] md:block">
          <div className="mx-auto flex max-w-6xl items-center gap-1 px-6">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? "border-[var(--accent)] text-[var(--accent)]"
                      : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon size={18} weight={active ? "fill" : "regular"} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${
                active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon size={20} weight={active ? "fill" : "regular"} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
