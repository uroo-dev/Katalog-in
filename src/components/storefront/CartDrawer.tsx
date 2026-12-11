"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  ShoppingCart,
  Trash,
  WarningCircle,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { useStoreCart } from "@/components/storefront/CartProvider";
import { formatRupiah } from "@/lib/format";
import { generateClientUuid } from "@/lib/client-utils";
import type { FulfillmentType } from "@/lib/validators";

interface ValidationState {
  loading: boolean;
  priceChanges: Array<{
    variantId: string;
    productName: string;
    variantName: string;
    expectedUnitPrice: number;
    actualUnitPrice: number;
  }>;
  insufficientStockItems: Array<{
    variantId: string;
    productName: string;
    variantName: string;
    requestedQty: number;
    availableStock: number;
  }>;
  latestItems: Array<{
    variantId: string;
    unitPrice: number;
    stock: number | null;
  }>;
  removedNotice: string | null;
}

export function CartDrawer({
  storeSlug,
  isOpenStore,
  minOrder,
}: {
  storeSlug: string;
  isOpenStore: boolean;
  minOrder: number;
}) {
  const router = useRouter();
  const {
    items,
    totalQty,
    subtotal,
    updateQty,
    removeItem,
    syncUnitPrices,
    removeMany,
    clearCart,
  } = useStoreCart();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [step, setStep] = useState<"cart" | "checkout">("cart");
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateClientUuid());

  const [buyerName, setBuyerName] = useState("");
  const [buyerWa, setBuyerWa] = useState("");
  const [fulfillment, setFulfillment] = useState<FulfillmentType>("pickup");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [validation, setValidation] = useState<ValidationState>({
    loading: false,
    priceChanges: [],
    insufficientStockItems: [],
    latestItems: [],
    removedNotice: null,
  });

  // Regenerate idempotency key when cart composition changes
  useEffect(() => {
    setIdempotencyKey(generateClientUuid());
  }, [items]);

  const validateCartFromServer = useCallback(async () => {
    if (items.length === 0) return null;
    setValidation((prev) => ({ ...prev, loading: true, removedNotice: null }));
    try {
      const res = await fetch(`/api/public/stores/${storeSlug}/cart/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            variantId: i.variantId,
            qty: i.qty,
            expectedUnitPrice: i.unitPrice,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setValidation((prev) => ({ ...prev, loading: false }));
        return null;
      }

      const data = json.data;
      let removedNotice: string | null = null;
      if (Array.isArray(data.unavailableVariantIds) && data.unavailableVariantIds.length > 0) {
        removeMany(data.unavailableVariantIds);
        removedNotice = "Beberapa produk yang sudah tidak aktif atau terhapus dikeluarkan dari keranjang.";
      }

      setValidation({
        loading: false,
        priceChanges: data.priceChanges || [],
        insufficientStockItems: data.insufficientStockItems || [],
        latestItems: (data.items || []).map(
          (it: { variantId: string; unitPrice: number; stock: number | null }) => ({
            variantId: it.variantId,
            unitPrice: it.unitPrice,
            stock: it.stock,
          })
        ),
        removedNotice,
      });

      return data;
    } catch {
      setValidation((prev) => ({ ...prev, loading: false }));
      return null;
    }
  }, [items, removeMany, storeSlug]);

  useEffect(() => {
    if (drawerOpen && items.length > 0) {
      validateCartFromServer();
    }
  }, [drawerOpen, validateCartFromServer, items.length]);

  function handleConfirmPriceUpdates() {
    syncUnitPrices(
      validation.latestItems.map((it) => ({
        variantId: it.variantId,
        unitPrice: it.unitPrice,
        maxStock: it.stock,
      }))
    );
    setValidation((prev) => ({ ...prev, priceChanges: [] }));
  }

  function handleAdjustStock() {
    for (const issue of validation.insufficientStockItems) {
      if (issue.availableStock <= 0) {
        removeItem(issue.variantId);
      } else {
        updateQty(issue.variantId, issue.availableStock);
      }
    }
    setValidation((prev) => ({ ...prev, insufficientStockItems: [] }));
  }

  async function handleStartCheckout() {
    setError(null);
    const data = await validateCartFromServer();
    if (!data) {
      setError("Gagal memvalidasi keranjang, coba lagi.");
      return;
    }
    if (!data.isOpen) {
      setError("Toko sedang tutup");
      return;
    }
    if (data.priceChanges?.length > 0 || data.insufficientStockItems?.length > 0) {
      return;
    }
    if (data.subtotal < minOrder) {
      setError(`Minimal order adalah ${formatRupiah(minOrder)}`);
      return;
    }
    setStep("checkout");
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/public/stores/${storeSlug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          buyerName: buyerName.trim(),
          buyerWa: buyerWa.trim(),
          fulfillment,
          address: fulfillment === "delivery" ? address.trim() : null,
          note: note.trim() || null,
          items: items.map((i) => ({
            variantId: i.variantId,
            qty: i.qty,
            expectedUnitPrice: i.unitPrice,
          })),
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        if (json.code === "PRICE_CHANGED" || json.code === "INSUFFICIENT_STOCK") {
          setStep("cart");
          await validateCartFromServer();
          return;
        }
        setError(json.error || "Checkout gagal, silakan periksa kembali data Anda");
        return;
      }

      clearCart();
      setDrawerOpen(false);
      if (json.data?.waUrl) {
        window.open(json.data.waUrl, "_blank", "noopener,noreferrer");
      }
      router.push(json.data.statusPath);
    } catch {
      setError("Koneksi bermasalah saat membuat pesanan");
    } finally {
      setSubmitting(false);
    }
  }

  const belowMinOrder = subtotal < minOrder;
  const hasBlockers =
    !isOpenStore ||
    belowMinOrder ||
    validation.priceChanges.length > 0 ||
    validation.insufficientStockItems.length > 0 ||
    items.length === 0;

  return (
    <>
      {totalQty > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4">
          <div className="mx-auto max-w-md">
            <button
              type="button"
              onClick={() => {
                setStep("cart");
                setDrawerOpen(true);
              }}
              className="flex h-14 w-full items-center justify-between rounded-2xl bg-[var(--accent)] px-4 text-[var(--accent-ink)] shadow-lg transition-transform active:scale-[0.99] hover:bg-[var(--accent-hover)]"
            >
              <span className="inline-flex items-center gap-2.5 text-sm font-bold">
                <ShoppingCart size={20} weight="fill" />
                <span>{totalQty} item</span>
              </span>
              <span className="font-mono text-sm font-bold">
                {formatRupiah(subtotal)} · Keranjang
              </span>
            </button>
          </div>
        </div>
      )}

      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang dan Checkout"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <h2 className="text-base font-bold">
                {step === "cart" ? "Keranjang Belanja" : "Data Pemesan"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup keranjang"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
              >
                <X size={18} />
              </button>
            </div>

            {!isOpenStore && (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-medium text-amber-700 dark:text-amber-300">
                Toko sedang tutup sementara. Checkout dinonaktifkan hingga toko buka kembali.
              </div>
            )}

            {validation.removedNotice && (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                {validation.removedNotice}
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {validation.priceChanges.length > 0 && (
              <div className="mt-4 space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-200">
                  <WarningCircle size={16} weight="fill" />
                  Harga produk diperbarui oleh penjual:
                </p>
                {validation.priceChanges.map((pc) => (
                  <p key={pc.variantId}>
                    {pc.productName}
                    {pc.variantName !== "Standar" ? ` (${pc.variantName})` : ""}:{" "}
                    <span className="line-through opacity-70">
                      {formatRupiah(pc.expectedUnitPrice)}
                    </span>{" "}
                    {"->"}{" "}
                    <span className="font-mono font-bold">
                      {formatRupiah(pc.actualUnitPrice)}
                    </span>
                  </p>
                ))}
                <button
                  type="button"
                  onClick={handleConfirmPriceUpdates}
                  className="mt-1 h-9 rounded-lg bg-amber-600 px-3 font-semibold text-white hover:bg-amber-700"
                >
                  Setujui Harga Baru
                </button>
              </div>
            )}

            {validation.insufficientStockItems.length > 0 && (
              <div className="mt-4 space-y-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs">
                <p className="font-bold text-red-700 dark:text-red-300">
                  Stok berubah sejak masuk keranjang:
                </p>
                {validation.insufficientStockItems.map((issue) => (
                  <p key={issue.variantId}>
                    {issue.productName}
                    {issue.variantName !== "Standar" ? ` (${issue.variantName})` : ""}: diminta{" "}
                    {issue.requestedQty}, tersedia {issue.availableStock}
                  </p>
                ))}
                <button
                  type="button"
                  onClick={handleAdjustStock}
                  className="mt-1 h-9 rounded-lg bg-red-600 px-3 font-semibold text-white hover:bg-red-700"
                >
                  Sesuaikan Jumlah Otomatis
                </button>
              </div>
            )}

            {step === "cart" ? (
              <div className="mt-4 space-y-4">
                {items.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                    Keranjang masih kosong.
                  </p>
                ) : (
                  <>
                    <div className="space-y-3">
                      {items.map((item) => (
                        <div
                          key={item.variantId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{item.productName}</p>
                            {item.variantName !== "Standar" && (
                              <p className="text-xs text-[var(--text-muted)]">
                                {item.variantName}
                              </p>
                            )}
                            <p className="mt-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                              {formatRupiah(item.unitPrice * item.qty)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateQty(item.variantId, item.qty - 1)}
                              aria-label="Kurangi jumlah"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)]"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-bold">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.variantId, item.qty + 1)}
                              disabled={
                                item.maxStock !== null && item.qty >= item.maxStock
                              }
                              aria-label="Tambah jumlah"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
                            >
                              <Plus size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.variantId)}
                              aria-label="Hapus item"
                              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-red-600 dark:text-red-400"
                            >
                              <Trash size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Subtotal</span>
                        <span className="font-mono font-bold">{formatRupiah(subtotal)}</span>
                      </div>
                      {minOrder > 0 && (
                        <p
                          className={`text-xs ${
                            belowMinOrder
                              ? "text-amber-700 dark:text-amber-300"
                              : "text-[var(--text-muted)]"
                          }`}
                        >
                          Minimal order toko: {formatRupiah(minOrder)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={hasBlockers || validation.loading}
                      onClick={handleStartCheckout}
                      className="h-12 w-full rounded-xl bg-[var(--accent)] text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
                    >
                      {validation.loading ? "Mengecek harga & stok..." : "Lanjut Checkout"}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="mt-4 space-y-3.5">
                <div className="space-y-1">
                  <label htmlFor="buyer-name" className="block text-xs font-semibold">
                    Nama Pembeli
                  </label>
                  <input
                    id="buyer-name"
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="buyer-wa" className="block text-xs font-semibold">
                    Nomor WhatsApp Anda
                  </label>
                  <input
                    id="buyer-wa"
                    type="tel"
                    required
                    value={buyerWa}
                    onChange={(e) => setBuyerWa(e.target.value)}
                    placeholder="081234567890"
                    className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 font-mono text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold">Metode Pengambilan</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFulfillment("pickup")}
                      className={`h-10 rounded-xl border text-xs font-semibold ${
                        fulfillment === "pickup"
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface)]"
                      }`}
                    >
                      Ambil di Tempat
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillment("delivery")}
                      className={`h-10 rounded-xl border text-xs font-semibold ${
                        fulfillment === "delivery"
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface)]"
                      }`}
                    >
                      Dikirim
                    </button>
                  </div>
                </div>

                {fulfillment === "delivery" && (
                  <div className="space-y-1">
                    <label htmlFor="buyer-address" className="block text-xs font-semibold">
                      Alamat Pengiriman (Ongkir dibicarakan via WA)
                    </label>
                    <textarea
                      id="buyer-address"
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jalan, nomor rumah, patokan, kecamatan"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-sm outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label htmlFor="buyer-note" className="block text-xs font-semibold">
                      Catatan (Opsional)
                    </label>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {note.length}/300
                    </span>
                  </div>
                  <textarea
                    id="buyer-note"
                    rows={2}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Kurangi es, kirim jam 2 siang"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm">
                  <span className="font-medium">Total Pesanan</span>
                  <span className="font-mono font-bold text-[var(--accent)]">
                    {formatRupiah(subtotal)}
                  </span>
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className="h-12 rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-semibold"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !isOpenStore}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                  >
                    <WhatsappLogo size={18} weight="fill" />
                    {submitting ? "Membuat Pesanan..." : "Pesan via WhatsApp"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
