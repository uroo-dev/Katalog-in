"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Storefront, UploadSimple } from "@phosphor-icons/react";

interface StoreQuickFormProps {
  initialStore: {
    name: string;
    slug: string;
    waNumber: string;
    bio: string | null;
    logoPath: string | null;
    isOpen: boolean;
    minOrder: number;
    openHoursSummary: string;
  };
}

export function StoreQuickForm({ initialStore }: StoreQuickFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialStore.name);
  const [slug, setSlug] = useState(initialStore.slug);
  const [waNumber, setWaNumber] = useState(initialStore.waNumber);
  const [bio, setBio] = useState(initialStore.bio ?? "");
  const [logoPath, setLogoPath] = useState(initialStore.logoPath ?? "");
  const [isOpen, setIsOpen] = useState(initialStore.isOpen);
  const [minOrder, setMinOrder] = useState(String(initialStore.minOrder));
  const [openHoursSummary, setOpenHoursSummary] = useState(initialStore.openHoursSummary);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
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
        setError(json.error || "Upload logo gagal");
        return;
      }
      setLogoPath(json.data.path);
    } catch {
      setError("Gagal mengunggah logo");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);

    try {
      const parsedMinOrder = Number.parseInt(minOrder || "0", 10);
      if (Number.isNaN(parsedMinOrder) || parsedMinOrder < 0) {
        setError("Minimal order harus angka 0 atau lebih");
        return;
      }

      const res = await fetch("/api/dashboard/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          waNumber: waNumber.trim(),
          bio: bio.trim(),
          logoPath: logoPath || null,
          isOpen,
          minOrder: parsedMinOrder,
          openHours: openHoursSummary.trim() ? { summary: openHoursSummary.trim() } : null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal memperbarui toko");
        return;
      }

      setMessage("Pengaturan toko berhasil disimpan.");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Profil & Status Toko</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Jika slug diubah, link lama otomatis dialihkan (HTTP 301) ke slug baru.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={isOpen}
            onChange={(e) => setIsOpen(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          <span>{isOpen ? "Toko Buka" : "Toko Tutup Sementara"}</span>
        </label>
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

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="dash-store-name" className="block text-sm font-medium">
            Nama Toko
          </label>
          <input
            id="dash-store-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="dash-store-slug" className="block text-sm font-medium">
            Slug URL (/s/slug)
          </label>
          <input
            id="dash-store-slug"
            type="text"
            required
            value={slug}
            onChange={(e) =>
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
            }
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="dash-store-wa" className="block text-sm font-medium">
            Nomor WhatsApp Penjual
          </label>
          <input
            id="dash-store-wa"
            type="tel"
            required
            value={waNumber}
            onChange={(e) => setWaNumber(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="dash-min-order" className="block text-sm font-medium">
            Minimal Total Order (Rp)
          </label>
          <input
            id="dash-min-order"
            type="number"
            min={0}
            step={500}
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="dash-open-hours" className="block text-sm font-medium">
            Jam Operasional
          </label>
          <input
            id="dash-open-hours"
            type="text"
            maxLength={100}
            value={openHoursSummary}
            onChange={(e) => setOpenHoursSummary(e.target.value)}
            placeholder="Senin - Sabtu, 09.00 - 20.00 WIB"
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <div className="flex items-center justify-between">
            <label htmlFor="dash-store-bio" className="block text-sm font-medium">
              Bio Toko
            </label>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {bio.length}/160
            </span>
          </div>
          <textarea
            id="dash-store-bio"
            rows={2}
            maxLength={160}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <label className="block text-sm font-medium">Logo Toko</label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)]">
              {logoPath ? (
                <img src={logoPath} alt={name} className="h-full w-full object-cover" />
              ) : (
                <Storefront size={22} className="text-[var(--text-muted)]" />
              )}
            </div>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm font-medium hover:bg-[var(--surface-muted)]">
              <UploadSimple size={16} />
              {uploading ? "Mengompres..." : "Unggah Logo (maks. 2 MB)"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploading}
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="submit"
          disabled={saving || uploading}
          className="h-11 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
