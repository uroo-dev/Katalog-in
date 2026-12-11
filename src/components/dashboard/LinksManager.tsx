"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeSlash,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import { LINK_TYPES, type LinkType } from "@/lib/validators";

export interface StoreLinkDto {
  id: string;
  type: string;
  label: string;
  url: string;
  sortOrder: number;
  isVisible: boolean;
  clickCount: number;
}

const LINK_TYPE_LABELS: Record<LinkType, string> = {
  wa: "WhatsApp",
  instagram: "Instagram",
  tiktok: "TikTok",
  shopee: "Shopee",
  tokopedia: "Tokopedia",
  website: "Website",
  custom: "Custom",
};

export function LinksManager({ initialLinks }: { initialLinks: StoreLinkDto[] }) {
  const [links, setLinks] = useState<StoreLinkDto[]>(initialLinks);
  const [type, setType] = useState<LinkType>("instagram");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, label, url, isVisible: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal menambah link");
        return;
      }
      setLinks((prev) => [...prev, json.data.link]);
      setLabel("");
      setUrl("");
    } catch {
      setError("Gagal menghubungi server");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleVisible(link: StoreLinkDto) {
    setError(null);
    const res = await fetch(`/api/dashboard/links/${link.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !link.isVisible }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error || "Gagal mengubah visibilitas link");
      return;
    }
    setLinks((prev) => prev.map((item) => (item.id === link.id ? json.data.link : item)));
  }

  async function handleDelete(id: string) {
    setError(null);
    const res = await fetch(`/api/dashboard/links/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error || "Gagal menghapus link");
      return;
    }
    setLinks((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    const reordered = [...links];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setLinks(reordered);

    const res = await fetch("/api/dashboard/links", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((l) => l.id) }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error || "Gagal mengubah urutan link");
      setLinks(links);
      return;
    }
    setLinks(json.data.links);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Bio Link Toko</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Tambahkan hingga 10 tautan penting di halaman bio toko Anda.
            </p>
          </div>
          <span className="rounded-full bg-[var(--surface-muted)] px-3 py-1 font-mono text-xs font-semibold">
            {links.length} / 10
          </span>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleAdd} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <label htmlFor="link-type" className="mb-1 block text-xs font-medium">
              Jenis Link
            </label>
            <select
              id="link-type"
              value={type}
              onChange={(e) => setType(e.target.value as LinkType)}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            >
              {LINK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {LINK_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="link-label" className="mb-1 block text-xs font-medium">
              Judul Tombol
            </label>
            <input
              id="link-label"
              type="text"
              required
              maxLength={60}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Contoh: Follow Instagram"
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="link-url" className="mb-1 block text-xs font-medium">
              {type === "wa" ? "Nomor WA atau URL wa.me" : "URL Tujuan (https://...)"}
            </label>
            <input
              id="link-url"
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={type === "wa" ? "081234567890" : "https://instagram.com/toko"}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="sm:col-span-12 flex justify-end">
            <button
              type="submit"
              disabled={loading || links.length >= 10}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Plus size={16} weight="bold" />
              {loading ? "Menambah..." : "Tambah Link"}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-2.5">
        {links.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
            Belum ada bio link. Tambahkan link Instagram, TikTok, atau marketplace Anda di atas.
          </div>
        ) : (
          links.map((link, index) => (
            <div
              key={link.id}
              className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-semibold uppercase">
                    {LINK_TYPE_LABELS[(link.type as LinkType) || "custom"] ?? link.type}
                  </span>
                  <p className="truncate text-sm font-bold">{link.label}</p>
                  {!link.isVisible && (
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      Disembunyikan
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate font-mono text-xs text-[var(--text-muted)]">
                  {link.url}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMove(index, -1)}
                  disabled={index === 0}
                  aria-label="Naikkan urutan"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--surface-muted)] disabled:opacity-40"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(index, 1)}
                  disabled={index === links.length - 1}
                  aria-label="Turunkan urutan"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--surface-muted)] disabled:opacity-40"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleVisible(link)}
                  aria-label={link.isVisible ? "Sembunyikan link" : "Tampilkan link"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--surface-muted)]"
                >
                  {link.isVisible ? <Eye size={16} /> : <EyeSlash size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(link.id)}
                  aria-label="Hapus link"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/30 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                >
                  <Trash size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
