"use client";

import { useState } from "react";
import {
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/format";
import { getStockBadge } from "@/lib/whatsapp";

export interface CategoryDto {
  id: string;
  name: string;
}

export interface ProductVariantDto {
  id: string;
  name: string;
  sku: string | null;
  price: number | null;
  stock: number | null;
  isActive: boolean;
}

export interface ProductDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  categoryId: string | null;
  isActive: boolean;
  category: { id: string; name: string } | null;
  images: Array<{ id: string; path: string; sortOrder: number }>;
  variants: ProductVariantDto[];
}

interface VariantDraft {
  id?: string;
  name: string;
  sku: string;
  price: string;
  stock: string;
  unlimited: boolean;
  isActive: boolean;
}

function emptyVariantDraft(name = "Standar"): VariantDraft {
  return {
    name,
    sku: "",
    price: "",
    stock: "10",
    unlimited: false,
    isActive: true,
  };
}

export function ProductsManager({
  initialProducts,
  initialCategories,
}: {
  initialProducts: ProductDto[];
  initialCategories: CategoryDto[];
}) {
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);
  const [categories, setCategories] = useState<CategoryDto[]>(initialCategories);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("25000");
  const [categoryId, setCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imagePaths, setImagePaths] = useState<string[]>([]);
  const [hasVariants, setHasVariants] = useState(false);
  const [variants, setVariants] = useState<VariantDraft[]>([emptyVariantDraft()]);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openNewForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setBasePrice("25000");
    setCategoryId("");
    setIsActive(true);
    setImagePaths([]);
    setHasVariants(false);
    setVariants([emptyVariantDraft("Standar")]);
    setError(null);
    setShowForm(true);
  }

  function openEditForm(product: ProductDto) {
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description ?? "");
    setBasePrice(String(product.basePrice));
    setCategoryId(product.categoryId ?? "");
    setIsActive(product.isActive);
    setImagePaths(product.images.map((img) => img.path));
    const multiVariant =
      product.variants.length > 1 ||
      (product.variants.length === 1 && product.variants[0].name !== "Standar");
    setHasVariants(multiVariant);
    setVariants(
      product.variants.length > 0
        ? product.variants.map((v) => ({
            id: v.id,
            name: v.name,
            sku: v.sku ?? "",
            price: v.price !== null ? String(v.price) : "",
            stock: v.stock !== null ? String(v.stock) : "0",
            unlimited: v.stock === null,
            isActive: v.isActive,
          }))
        : [emptyVariantDraft()]
    );
    setError(null);
    setShowForm(true);
  }

  async function handleUploadFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = 5 - imagePaths.length;
    if (remainingSlots <= 0) {
      setError("Maksimal 5 foto per produk");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const uploadedPaths: string[] = [];
      for (const file of files.slice(0, remainingSlots)) {
        if (file.size > 2 * 1024 * 1024) {
          setError(`Foto "${file.name}" melebihi batas 2 MB`);
          continue;
        }
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/dashboard/uploads", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.error || "Upload foto gagal");
          continue;
        }
        uploadedPaths.push(json.data.path);
      }
      if (uploadedPaths.length > 0) {
        setImagePaths((prev) => [...prev, ...uploadedPaths].slice(0, 5));
      }
    } catch {
      setError("Gagal mengunggah foto");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleAddCategory() {
    if (!newCategoryName.trim()) return;
    setError(null);
    const res = await fetch("/api/dashboard/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName.trim() }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error || "Gagal menambah kategori");
      return;
    }
    setCategories((prev) => [...prev, json.data.category]);
    setCategoryId(json.data.category.id);
    setNewCategoryName("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (imagePaths.length === 0) {
      setError("Unggah minimal 1 foto produk (maks. 2 MB per foto)");
      return;
    }

    const parsedBasePrice = Number.parseInt(basePrice, 10);
    if (Number.isNaN(parsedBasePrice) || parsedBasePrice < 0) {
      setError("Harga dasar harus berupa bilangan bulat rupiah 0 atau lebih");
      return;
    }

    const preparedVariants = (hasVariants ? variants : [variants[0]]).map((v, idx) => {
      const parsedPrice =
        hasVariants && v.price.trim() !== ""
          ? Number.parseInt(v.price.trim(), 10)
          : null;
      const parsedStock = v.unlimited ? null : Number.parseInt(v.stock || "0", 10);
      return {
        id: v.id,
        name: hasVariants ? v.name.trim() || `Varian ${idx + 1}` : "Standar",
        sku: v.sku.trim() || null,
        price: parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null,
        stock: parsedStock !== null && !Number.isNaN(parsedStock) ? parsedStock : 0,
        isActive: v.isActive,
      };
    });

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/dashboard/products/${editingId}`
        : "/api/dashboard/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          basePrice: parsedBasePrice,
          categoryId: categoryId || null,
          isActive,
          imagePaths,
          variants: preparedVariants,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal menyimpan produk");
        return;
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((item) => (item.id === editingId ? json.data.product : item))
        );
      } else {
        setProducts((prev) => [json.data.product, ...prev]);
      }
      setShowForm(false);
    } catch {
      setError("Terjadi kesalahan saat menyimpan produk");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    setError(null);
    const res = await fetch(`/api/dashboard/products/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error || "Gagal menghapus produk");
      return;
    }
    setProducts((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold">Katalog Produk & Stok</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Kelola produk, foto WebP otomatis (maks. 2 MB), varian, dan stok tersedia.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
        >
          <Plus size={18} weight="bold" />
          Tambah Produk
        </button>
      </div>

      {error && !showForm && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <h2 className="text-base font-bold">
              {editingId ? "Edit Produk" : "Tambah Produk Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Tutup form"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
            >
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="prod-name" className="block text-sm font-medium">
                Nama Produk
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Es Kopi Susu Aren"
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-price" className="block text-sm font-medium">
                Harga Dasar (Rupiah)
              </label>
              <input
                id="prod-price"
                type="number"
                min={0}
                required
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 font-mono text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-category" className="block text-sm font-medium">
                Kategori (Opsional)
              </label>
              <div className="flex gap-2">
                <select
                  id="prod-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)]"
                >
                  <option value="">Tanpa Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Buat kategori baru..."
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                >
                  Tambah
                </button>
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="prod-desc" className="block text-sm font-medium">
                Deskripsi (Teks Biasa)
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Espresso blend house roast dengan susu segar dan gula aren organik."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium">
                  Foto Produk (1-5 foto, maks. 2 MB)
                </label>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {imagePaths.length}/5
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {imagePaths.map((imgPath, idx) => (
                  <div
                    key={`${imgPath}-${idx}`}
                    className="relative h-20 w-20 overflow-hidden rounded-xl border border-[var(--border-subtle)]"
                  >
                    <img src={imgPath} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setImagePaths((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Hapus foto"
                      className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <X size={12} weight="bold" />
                    </button>
                  </div>
                ))}

                {imagePaths.length < 5 && (
                  <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface)] text-xs text-[var(--text-muted)] hover:border-[var(--accent)]">
                    <UploadSimple size={18} />
                    <span>{uploading ? "..." : "Upload"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploading}
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="space-y-3 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={hasVariants}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setHasVariants(next);
                      if (next && variants.length === 1 && variants[0].name === "Standar") {
                        setVariants([emptyVariantDraft("Reguler")]);
                      }
                    }}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Produk punya variasi (ukuran, rasa, warna)
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Produk Aktif
                </label>
              </div>

              {!hasVariants ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-1 space-y-1">
                      <label htmlFor="single-stock" className="block text-xs font-medium">
                        Stok Tersedia
                      </label>
                      <input
                        id="single-stock"
                        type="number"
                        min={0}
                        disabled={variants[0]?.unlimited}
                        value={variants[0]?.stock ?? "0"}
                        onChange={(e) =>
                          setVariants([{ ...variants[0], stock: e.target.value }])
                        }
                        className="h-10 w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 font-mono text-sm disabled:opacity-50"
                      />
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={variants[0]?.unlimited ?? false}
                        onChange={(e) =>
                          setVariants([{ ...variants[0], unlimited: e.target.checked }])
                        }
                        className="h-4 w-4 accent-[var(--accent)]"
                      />
                      Tanpa batas (Made-to-order / Jasa)
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 sm:grid-cols-12 sm:items-end"
                    >
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-xs font-medium">Nama Varian</label>
                        <input
                          type="text"
                          required
                          value={v.name}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, name: e.target.value } : row
                              )
                            )
                          }
                          placeholder="M / Merah"
                          className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 text-sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-xs font-medium">
                          Harga Opsional (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={v.price}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, price: e.target.value } : row
                              )
                            )
                          }
                          placeholder="Ikut harga dasar"
                          className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 font-mono text-sm"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-medium">Stok</label>
                        <input
                          type="number"
                          min={0}
                          disabled={v.unlimited}
                          value={v.stock}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, stock: e.target.value } : row
                              )
                            )
                          }
                          className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 font-mono text-sm disabled:opacity-50"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 sm:col-span-3">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={v.unlimited}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, unlimited: e.target.checked } : row
                                )
                              )
                            }
                            className="h-4 w-4 accent-[var(--accent)]"
                          />
                          Tanpa batas
                        </label>
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setVariants((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Hapus varian"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/30 text-red-600 dark:text-red-400"
                          >
                            <Trash size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [...prev, emptyVariantDraft(`Varian ${prev.length + 1}`)])
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <Plus size={14} weight="bold" />
                    Tambah Varian
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-11 rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-medium hover:bg-[var(--surface-muted)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-11 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Produk"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-muted)] md:col-span-2">
            Belum ada produk. Klik &quot;Tambah Produk&quot; untuk menambahkan item pertama Anda.
          </div>
        ) : (
          products.map((product) => {
            const firstImage = product.images[0]?.path;
            const totalFinite = product.variants.some((v) => v.stock === null)
              ? null
              : product.variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
            const stockBadge = getStockBadge(totalFinite);

            return (
              <div
                key={product.id}
                className="flex gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)]">
                  {firstImage ? (
                    <img
                      src={firstImage}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{product.name}</p>
                      <p className="font-mono text-sm font-semibold text-[var(--accent)]">
                        {formatRupiah(product.basePrice)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        product.isActive
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                      }`}
                    >
                      {product.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>
                      {product.variants.length} varian ·{" "}
                      {totalFinite === null ? "Tanpa batas" : stockBadge.label}
                    </span>
                    {product.category && (
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5">
                        {product.category.name}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(product)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                    >
                      <PencilSimple size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-500/30 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    >
                      <Trash size={14} />
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
