"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  Check,
  Code,
  Info,
  MagicWand,
  PaintBrush,
  Palette,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { CopyButton } from "@/components/common/CopyButton";
import {
  StorefrontView,
  type PublicStorefrontProps,
} from "@/components/storefront/StorefrontView";
import {
  DEFAULT_TEMPLATE,
  SAMPLE_HTML_FOR_CONVERTER,
  TEMPLATE_PRESETS,
  type CardRadius,
  type CatalogLayout,
  type HeroAlign,
  type LinkStyle,
  type StoreTemplateConfig,
  type StoreTemplateTokens,
  type TemplateSegment,
} from "@/lib/template-presets";

interface TemplateManagerProps {
  initialTemplate: StoreTemplateConfig;
  initialSegments: TemplateSegment[] | null;
  storePreview: PublicStorefrontProps["store"];
  sampleLinks: PublicStorefrontProps["links"];
  sampleProducts: PublicStorefrontProps["products"];
  usingSampleFallback?: boolean;
}

const TOKEN_FIELDS_DOCS = [
  { key: "bgColor", desc: "Warna latar halaman toko (hex 6 digit, misal #faf9f7)." },
  { key: "surfaceColor", desc: "Warna latar kartu produk, header, dan tombol link." },
  { key: "mutedColor", desc: "Warna area sekunder atau placeholder foto produk." },
  { key: "borderColor", desc: "Warna garis tepi kartu dan pemisah bagian." },
  { key: "textColor", desc: "Warna teks utama judul dan nama produk." },
  { key: "subtextColor", desc: "Warna teks bio, jam buka, dan keterangan kecil." },
  { key: "accentColor", desc: "Warna aksen utama harga, ikon, dan tombol checkout." },
  { key: "accentTextColor", desc: "Warna teks di atas tombol aksen." },
  { key: "cardRadius", desc: "Kelengkungan sudut: none | md | xl | 2xl | full." },
  { key: "linkStyle", desc: "Gaya tombol bio link: card | pill | outline." },
  { key: "catalogLayout", desc: "Susunan produk: grid-2 (2 kolom) | list (1 kolom datar)." },
  { key: "heroAlign", desc: "Posisi header toko: center | left." },
];

const PLACEHOLDER_DOCS = [
  { token: "{{store.logo}}", desc: "Logo toko otomatis (atau inisial toko jika belum ada logo)." },
  { token: "{{store.name}}", desc: "Nama toko (otomatis di-escape aman)." },
  { token: "{{store.bio}}", desc: "Deskripsi singkat / bio toko." },
  { token: "{{store.status}}", desc: "Status toko saat ini: 'Buka' atau 'Sedang tutup'." },
  { token: "{{store.openHours}}", desc: "Ringkasan jam operasional toko." },
  { token: "{{store.slug}}", desc: "Slug URL publik toko." },
  { token: "{{links}}", desc: "Slot wajib untuk merender daftar Bio Link interaktif." },
  { token: "{{catalog}}", desc: "Slot wajib untuk katalog produk, varian, stok, dan keranjang WA." },
  { token: "{{payment}}", desc: "Slot metode pembayaran (rekening & QRIS bisa disalin pembeli)." },
];

function computeContrastingInk(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#18181b" : "#ffffff";
}

export function TemplateManager({
  initialTemplate,
  initialSegments,
  storePreview,
  sampleLinks,
  sampleProducts,
  usingSampleFallback = false,
}: TemplateManagerProps) {
  const [activeTemplate, setActiveTemplate] = useState<StoreTemplateConfig>(initialTemplate);
  const [previewSegments, setPreviewSegments] = useState<TemplateSegment[] | null>(initialSegments);
  const [jsonCode, setJsonCode] = useState<string>(() =>
    JSON.stringify(initialTemplate, null, 2)
  );
  const [htmlInput, setHtmlInput] = useState<string>("");
  const [conversionNotes, setConversionNotes] = useState<string[]>([]);
  const [converting, setConverting] = useState(false);
  const [validatingJson, setValidatingJson] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function selectPreset(preset: StoreTemplateConfig) {
    setError(null);
    setSuccess(null);
    setConversionNotes([]);
    setActiveTemplate(preset);
    setPreviewSegments(null);
    setJsonCode(JSON.stringify(preset, null, 2));
  }

  function updateToken<K extends keyof StoreTemplateTokens>(
    key: K,
    value: StoreTemplateTokens[K]
  ) {
    setError(null);
    setSuccess(null);
    setActiveTemplate((prev) => {
      const nextTokens: StoreTemplateTokens = {
        ...prev.tokens,
        [key]: value,
      };
      if (key === "accentColor" && typeof value === "string") {
        nextTokens.accentTextColor = computeContrastingInk(value);
      }
      const next: StoreTemplateConfig = {
        ...prev,
        tokens: nextTokens,
      };
      setJsonCode(JSON.stringify(next, null, 2));
      return next;
    });
  }

  async function handleConvertHtml() {
    setError(null);
    setSuccess(null);
    setConversionNotes([]);
    if (!htmlInput.trim()) {
      setError("Masukkan atau tempel kode HTML terlebih dahulu.");
      return;
    }

    setConverting(true);
    try {
      const res = await fetch("/api/dashboard/template/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: htmlInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengonversi kode HTML.");
        return;
      }

      const converted = json.data.template as StoreTemplateConfig;
      const segments = (json.data.previewSegments ?? null) as TemplateSegment[] | null;
      const notes = (json.data.notes ?? []) as string[];

      setActiveTemplate(converted);
      setPreviewSegments(segments);
      setJsonCode(JSON.stringify(converted, null, 2));
      setConversionNotes(notes);
      setSuccess(
        "HTML berhasil dikonversi ke Kode Template. Cek pratinjau lalu klik Simpan Tampilan."
      );
    } catch {
      setError("Gagal terhubung ke server saat mengonversi HTML.");
    } finally {
      setConverting(false);
    }
  }

  async function processJsonCode(): Promise<{
    template: StoreTemplateConfig;
    segments: TemplateSegment[] | null;
  } | null> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonCode);
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Format JSON tidak valid";
      setError(`JSON tidak valid: ${detail}`);
      return null;
    }

    setValidatingJson(true);
    try {
      const res = await fetch("/api/dashboard/template/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: parsed }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Struktur kode template belum sesuai.");
        return null;
      }

      const normalized = json.data.template as StoreTemplateConfig;
      const segments = (json.data.previewSegments ?? null) as TemplateSegment[] | null;
      setActiveTemplate(normalized);
      setPreviewSegments(segments);
      setJsonCode(JSON.stringify(normalized, null, 2));
      return { template: normalized, segments };
    } catch {
      setError("Gagal memvalidasi kode template ke server.");
      return null;
    } finally {
      setValidatingJson(false);
    }
  }

  async function handleFormatAndPreview() {
    setError(null);
    setSuccess(null);
    const result = await processJsonCode();
    if (result) {
      setSuccess("Kode template berhasil diterapkan ke pratinjau.");
    }
  }

  async function handleSaveTemplate() {
    setError(null);
    setSuccess(null);

    const validated = await processJsonCode();
    if (!validated) return;

    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeConfig: validated.template }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan tampilan toko.");
        return;
      }

      setSuccess("Tampilan toko berhasil disimpan dan aktif di halaman publik!");
    } catch {
      setError("Gagal terhubung ke server saat menyimpan tampilan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Tampilan &amp; Template Toko</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Pilih preset siap pakai, atur warna, konversi HTML/CSS Anda, atau edit kode template JSON langsung.
          </p>
        </div>
        <Link
          href={`/s/${storePreview.slug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
        >
          <ArrowSquareOut size={15} />
          Lihat Toko Publik
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <WarningCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-sm font-medium text-[var(--accent)]">
          <span className="flex items-center gap-2">
            <Check size={18} weight="bold" />
            {success}
          </span>
          <Link
            href={`/s/${storePreview.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 font-bold underline"
          >
            Buka /s/{storePreview.slug}
            <ArrowSquareOut size={14} />
          </Link>
        </div>
      )}

      {/* Bagian 1: Preset & Warna Cepat */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette size={20} weight="duotone" className="text-[var(--accent)]" />
            <h2 className="text-base font-bold">1. Pilih Template Bawaan</h2>
          </div>
          <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-muted)]">
            Aktif: {activeTemplate.name}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATE_PRESETS.map((preset) => {
            const isSelected =
              activeTemplate.presetId === preset.presetId && !activeTemplate.htmlLayout;
            return (
              <button
                key={preset.presetId}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                  isSelected
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                    : "border-[var(--border-subtle)] hover:border-[var(--accent)]/50"
                }`}
              >
                <div
                  className="flex h-14 w-full items-center justify-between rounded-lg border px-3"
                  style={{
                    backgroundColor: preset.tokens.bgColor,
                    borderColor: preset.tokens.borderColor,
                    color: preset.tokens.textColor,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-6 w-6 rounded-md border"
                      style={{
                        backgroundColor: preset.tokens.surfaceColor,
                        borderColor: preset.tokens.borderColor,
                      }}
                    />
                    <span className="text-xs font-bold">Aa</span>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: preset.tokens.accentColor,
                      color: preset.tokens.accentTextColor,
                    }}
                  >
                    Beli
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-sm font-bold">{preset.name}</span>
                  {isSelected && (
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                      Dipakai
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Link: {preset.tokens.linkStyle} · Katalog: {preset.tokens.catalogLayout}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Sesuaikan Cepat (Warna &amp; Gaya)
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Latar Halaman</span>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2 py-1.5">
                <input
                  type="color"
                  value={activeTemplate.tokens.bgColor}
                  onChange={(e) => updateToken("bgColor", e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px]">{activeTemplate.tokens.bgColor}</span>
              </div>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Warna Kartu</span>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2 py-1.5">
                <input
                  type="color"
                  value={activeTemplate.tokens.surfaceColor}
                  onChange={(e) => updateToken("surfaceColor", e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px]">{activeTemplate.tokens.surfaceColor}</span>
              </div>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Warna Teks</span>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2 py-1.5">
                <input
                  type="color"
                  value={activeTemplate.tokens.textColor}
                  onChange={(e) => updateToken("textColor", e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px]">{activeTemplate.tokens.textColor}</span>
              </div>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Warna Aksen</span>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2 py-1.5">
                <input
                  type="color"
                  value={activeTemplate.tokens.accentColor}
                  onChange={(e) => updateToken("accentColor", e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px]">{activeTemplate.tokens.accentColor}</span>
              </div>
            </label>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Sudut Kartu</span>
              <select
                value={activeTemplate.tokens.cardRadius}
                onChange={(e) => updateToken("cardRadius", e.target.value as CardRadius)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium"
              >
                <option value="none">Tajam (none)</option>
                <option value="md">Sedang (md)</option>
                <option value="xl">Halus (xl)</option>
                <option value="2xl">Bulat (2xl)</option>
                <option value="full">Ekstra Bulat (full)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Gaya Bio Link</span>
              <select
                value={activeTemplate.tokens.linkStyle}
                onChange={(e) => updateToken("linkStyle", e.target.value as LinkStyle)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium"
              >
                <option value="card">Kartu (card)</option>
                <option value="pill">Kapsul (pill)</option>
                <option value="outline">Garis Tepi (outline)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Tata Letak Katalog</span>
              <select
                value={activeTemplate.tokens.catalogLayout}
                onChange={(e) => updateToken("catalogLayout", e.target.value as CatalogLayout)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium"
              >
                <option value="grid-2">2 Kolom (grid-2)</option>
                <option value="list">Daftar Datar (list)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--text-muted)]">Posisi Header</span>
              <select
                value={activeTemplate.tokens.heroAlign}
                onChange={(e) => updateToken("heroAlign", e.target.value as HeroAlign)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium"
              >
                <option value="center">Tengah (center)</option>
                <option value="left">Rata Kiri (left)</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Bagian 2: Converter HTML -> Kode Template Katalogin */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MagicWand size={20} weight="duotone" className="text-[var(--accent)]" />
            <h2 className="text-base font-bold">2. Converter HTML &amp; CSS ke Kode Template</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setHtmlInput(SAMPLE_HTML_FOR_CONVERTER);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
          >
            <Sparkle size={14} />
            Muat Contoh HTML
          </button>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
          Tempel kode HTML beserta blok <code>&lt;style&gt;...&lt;/style&gt;</code> jika ada. Converter akan membaca warna utama, sudut kartu, men-scope CSS dengan aman, membersihkan tag berisiko, dan menghasilkan Kode Template JSON Katalogin siap pakai.
        </p>

        <textarea
          value={htmlInput}
          onChange={(e) => setHtmlInput(e.target.value)}
          rows={9}
          placeholder={'<style>\n  body { background: #0f172a; color: #f8fafc; }\n</style>\n<div class="hero-banner">\n  <h1>{{store.name}}</h1>\n</div>\n{{links}}\n{{catalog}}'}
          className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 font-mono text-xs leading-relaxed outline-none focus:border-[var(--accent)]"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleConvertHtml}
            disabled={converting}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-50"
          >
            <MagicWand size={16} />
            {converting ? "Mengonversi..." : "Konversi ke Kode Template"}
          </button>
        </div>

        {conversionNotes.length > 0 && (
          <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3">
            <p className="text-xs font-bold">Ringkasan Hasil Konversi:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--text-muted)]">
              {conversionNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Bagian 3: Editor Kode Template JSON & Pratinjau Langsung */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code size={20} weight="duotone" className="text-[var(--accent)]" />
              <h2 className="text-base font-bold">3. Editor Kode Template (JSON)</h2>
            </div>
            <CopyButton value={jsonCode} label="Salin Kode" />
          </div>

          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            Anda dapat mengedit langsung token warna, <code>customCss</code>, atau <code>htmlLayout</code> di bawah ini, lalu klik Format &amp; Pratinjau atau Simpan Tampilan.
          </p>

          <textarea
            value={jsonCode}
            onChange={(e) => setJsonCode(e.target.value)}
            rows={18}
            spellCheck={false}
            className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 font-mono text-xs leading-relaxed outline-none focus:border-[var(--accent)]"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleFormatAndPreview}
              disabled={validatingJson || saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-semibold hover:bg-[var(--surface-muted)] disabled:opacity-50"
            >
              {validatingJson ? "Memeriksa..." : "Format & Pratinjau"}
            </button>

            <button
              type="button"
              onClick={() => selectPreset(DEFAULT_TEMPLATE)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-semibold hover:bg-[var(--surface-muted)] disabled:opacity-50"
            >
              Reset Default
            </button>

            <button
              type="button"
              onClick={handleSaveTemplate}
              disabled={saving || validatingJson}
              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-50"
            >
              <PaintBrush size={16} />
              {saving ? "Menyimpan..." : "Simpan Tampilan"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Pratinjau Langsung</h2>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">360px Mobile</span>
          </div>

          {usingSampleFallback && (
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Produk/tautan contoh ditampilkan agar hasil desain terlihat lengkap.
            </p>
          )}

          <div className="mx-auto mt-3 max-w-[390px] overflow-hidden rounded-[2rem] border-4 border-[var(--border-subtle)] bg-[var(--surface)] shadow-sm">
            <div className="max-h-[640px] overflow-y-auto">
              <StorefrontView
                store={storePreview}
                links={sampleLinks}
                products={sampleProducts}
                template={activeTemplate}
                customSegments={previewSegments}
                previewMode
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bagian 4: Panduan Format Kode Template */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
        <div className="flex items-center gap-2">
          <Info size={20} weight="duotone" className="text-[var(--accent)]" />
          <h2 className="text-base font-bold">4. Panduan Format Kode Template Katalogin</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold">Bentuk Struktur JSON (v1)</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Kode template Katalogin berbentuk objek JSON agar pengaturan warna, gaya link, CSS custom, dan susunan HTML tersimpan aman per toko tanpa merusak fitur keranjang &amp; checkout WhatsApp.
              </p>
              <pre className="mt-2 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed">
{`{
  "version": 1,
  "presetId": "custom",
  "name": "Nama Template",
  "tokens": { ... },
  "customCss": ".hero-banner { padding: 20px; }",
  "htmlLayout": "<div class='hero-banner'><h1>{{store.name}}</h1></div>{{links}}{{catalog}}"
}`}
              </pre>
            </div>

            <div>
              <h3 className="text-sm font-bold">Placeholder HTML yang Didukung</h3>
              <div className="mt-2 space-y-1.5">
                {PLACEHOLDER_DOCS.map((item) => (
                  <div
                    key={item.token}
                    className="flex flex-col gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <code className="font-mono font-bold text-[var(--accent)]">{item.token}</code>
                    <span className="text-[var(--text-muted)]">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold">Daftar Token Desain (`tokens`)</h3>
              <div className="mt-2 space-y-1.5">
                {TOKEN_FIELDS_DOCS.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <code className="font-mono font-bold">{item.key}</code>
                    <span className="text-[var(--text-muted)]">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3.5 text-xs">
              <h3 className="font-bold">Keamanan &amp; Aturan Converter HTML</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed text-[var(--text-muted)]">
                <li>
                  Tag <code>&lt;script&gt;</code>, event atribut (<code>onclick</code>), dan tautan <code>javascript:</code> otomatis dihapus (XSS protection).
                </li>
                <li>
                  Semua CSS di dalam <code>&lt;style&gt;</code> otomatis di-scope di bawah <code>.katalogin-tpl-root</code>, dan aturan <code>@import</code>, <code>url()</code>, <code>expression()</code>, atau <code>position</code> dihapus.
                </li>
                <li>
                  Komentar HTML <code>&lt;!-- LINKS --&gt;</code>, <code>&lt;!-- CATALOG --&gt;</code>, dan <code>&lt;!-- PAYMENT --&gt;</code> otomatis diubah menjadi slot interaktif <code>{"{{links}}"}</code>, <code>{"{{catalog}}"}</code>, dan <code>{"{{payment}}"}</code>.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
