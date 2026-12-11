"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Storefront,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";

function toSlugDraft(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

function previewNormalizedWa(raw: string): string {
  const stripped = raw.replace(/[\s+-]/g, "");
  if (!stripped) return "";
  return stripped.startsWith("0") ? `62${stripped.slice(1)}` : stripped;
}

export function OnboardingWizard({ userName }: { userName: string }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    reason?: string;
  }>({ checking: false, available: null });

  const [waNumber, setWaNumber] = useState("");
  const [bio, setBio] = useState("");
  const [openHoursSummary, setOpenHoursSummary] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slugTouched) {
      setSlug(toSlugDraft(storeName));
    }
  }, [storeName, slugTouched]);

  useEffect(() => {
    const trimmed = slug.trim().toLowerCase();
    if (trimmed.length < 3) {
      setSlugStatus({ checking: false, available: null });
      return;
    }

    const timer = setTimeout(async () => {
      setSlugStatus({ checking: true, available: null });
      try {
        const res = await fetch(`/api/public/stores/check-slug?slug=${encodeURIComponent(trimmed)}`);
        const json = await res.json();
        if (json.success && json.data) {
          setSlugStatus({
            checking: false,
            available: json.data.available,
            reason: json.data.reason,
          });
        }
      } catch {
        setSlugStatus({ checking: false, available: null });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [slug]);

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran logo maksimal 2 MB");
      return;
    }
    setError(null);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function handleNextFromStep1() {
    setError(null);
    if (storeName.trim().length < 2) {
      setError("Nama toko minimal 2 karakter");
      return;
    }
    if (slug.trim().length < 3 || slugStatus.available === false) {
      setError(slugStatus.reason || "Silakan gunakan slug toko yang valid dan tersedia");
      return;
    }
    setStep(2);
  }

  function handleNextFromStep2() {
    setError(null);
    const waPreview = previewNormalizedWa(waNumber);
    if (!/^62[0-9]{8,13}$/.test(waPreview)) {
      setError("Nomor WhatsApp tidak valid. Contoh: 081234567890 atau 6281234567890");
      return;
    }
    setStep(3);
  }

  async function handleFinish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: storeName.trim(),
          slug: slug.trim().toLowerCase(),
          waNumber: waNumber.trim(),
          bio: bio.trim(),
          openHours: openHoursSummary.trim()
            ? { summary: openHoursSummary.trim() }
            : null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal menyimpan toko");
        return;
      }

      if (logoFile) {
        const formData = new FormData();
        formData.append("file", logoFile);
        const uploadRes = await fetch("/api/dashboard/uploads", {
          method: "POST",
          body: formData,
        });
        const uploadJson = await uploadRes.json();
        if (uploadRes.ok && uploadJson.success && uploadJson.data?.path) {
          await fetch("/api/dashboard/store", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ logoPath: uploadJson.data.path }),
          });
        }
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat menyiapkan toko");
    } finally {
      setSubmitting(false);
    }
  }

  const normalizedWa = previewNormalizedWa(waNumber);

  return (
    <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
            <Storefront size={18} weight="bold" />
          </span>
          <span>Setup Toko Baru</span>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          Langkah {step} dari 3
        </span>
      </div>

      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Halo {userName}, lengkapi profil toko agar siap menerima pesanan via WhatsApp.
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full ${
              idx <= step ? "bg-[var(--accent)]" : "bg-[var(--surface-muted)]"
            }`}
          />
        ))}
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleFinish} className="mt-6 space-y-5">
        {step === 1 && (
          <>
            <div className="space-y-1.5">
              <label htmlFor="storeName" className="block text-sm font-medium">
                Nama Toko
              </label>
              <input
                id="storeName"
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Contoh: Kopi Senja Nusantara"
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="slug" className="block text-sm font-medium">
                Link Toko (Slug)
              </label>
              <div className="flex h-11 items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] focus-within:border-[var(--accent)]">
                <span className="border-r border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 font-mono text-xs text-[var(--text-muted)]">
                  /s/
                </span>
                <input
                  id="slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  placeholder="kopi-senja"
                  className="h-full min-w-0 flex-1 bg-transparent px-3 font-mono text-sm outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {slugStatus.checking && (
                  <span className="text-[var(--text-muted)]">Mengecek ketersediaan...</span>
                )}
                {!slugStatus.checking && slugStatus.available === true && (
                  <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                    <CheckCircle size={14} weight="fill" />
                    Slug tersedia
                  </span>
                )}
                {!slugStatus.checking && slugStatus.available === false && (
                  <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                    <WarningCircle size={14} weight="fill" />
                    {slugStatus.reason || "Slug tidak tersedia"}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextFromStep1}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              Lanjut ke Nomor WhatsApp
              <ArrowRight size={16} weight="bold" />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="space-y-1.5">
              <label htmlFor="waNumber" className="block text-sm font-medium">
                Nomor WhatsApp Penjual
              </label>
              <input
                id="waNumber"
                type="tel"
                required
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="081234567890"
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent)]"
              />
              <p className="text-xs text-[var(--text-muted)]">
                Otomatis dinormalisasi ke format internasional:{" "}
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {normalizedWa || "628..."}
                </span>
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="bio" className="block text-sm font-medium">
                  Bio Singkat Toko (Opsional)
                </label>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {bio.length}/160
                </span>
              </div>
              <textarea
                id="bio"
                rows={3}
                maxLength={160}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Kopi susu aren segar setiap hari. Pesan antar area Jakarta Selatan."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-medium hover:bg-[var(--surface-muted)]"
              >
                <ArrowLeft size={16} />
                Kembali
              </button>
              <button
                type="button"
                onClick={handleNextFromStep2}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Lanjut (Opsional)
                <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Logo Toko (Opsional)</label>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Preview logo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Storefront size={24} className="text-[var(--text-muted)]" />
                  )}
                </div>
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-medium hover:bg-[var(--surface-muted)]">
                  <UploadSimple size={16} />
                  Pilih Logo (maks. 2 MB)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="openHours" className="block text-sm font-medium">
                Jam Operasional (Opsional)
              </label>
              <input
                id="openHours"
                type="text"
                maxLength={100}
                value={openHoursSummary}
                onChange={(e) => setOpenHoursSummary(e.target.value)}
                placeholder="Senin - Minggu, 09.00 - 21.00 WIB"
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-medium hover:bg-[var(--surface-muted)]"
              >
                <ArrowLeft size={16} />
                Kembali
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {submitting ? "Menyimpan..." : "Selesai & Masuk Dashboard"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
