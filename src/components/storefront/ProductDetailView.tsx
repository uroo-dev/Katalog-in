"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  Minus,
  Plus,
  ShoppingCart,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { CartProvider, useStoreCart } from "@/components/storefront/CartProvider";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { formatRupiah } from "@/lib/format";
import { getTemplateCssVars, type StoreTemplateTokens } from "@/lib/template-presets";
import { buildProductInquiryWhatsAppUrl, getStockBadge } from "@/lib/whatsapp";

interface ProductDetailProps {
  store: {
    id: string;
    name: string;
    slug: string;
    waNumber: string;
    isOpen: boolean;
    minOrder: number;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    basePrice: number;
    images: string[];
    variants: Array<{
      id: string;
      name: string;
      price: number | null;
      stock: number | null;
    }>;
  };
  productAbsoluteUrl: string;
  themeTokens?: StoreTemplateTokens;
}

function ProductDetailInner({
  store,
  product,
  productAbsoluteUrl,
  themeTokens,
}: ProductDetailProps) {
  const { addItem } = useStoreCart();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const initialVariant =
    product.variants.find((v) => v.stock === null || v.stock > 0) ??
    product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(initialVariant?.id || "");
  const [qty, setQty] = useState(1);
  const [addedToast, setAddedToast] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const unitPrice = activeVariant?.price ?? product.basePrice;
  const stockBadge = getStockBadge(activeVariant ? activeVariant.stock : 0);
  const isOut = !activeVariant || stockBadge.status === "out";
  const showVariantPicker =
    product.variants.length > 1 ||
    (product.variants.length === 1 && product.variants[0].name !== "Standar");

  const inquiryWaUrl = buildProductInquiryWhatsAppUrl({
    storeName: store.name,
    storeWaNumber: store.waNumber,
    productName: product.name,
    productUrl: productAbsoluteUrl,
  });

  function handleSelectVariant(variantId: string) {
    setSelectedVariantId(variantId);
    setQty(1);
  }

  function handleAddToCart() {
    if (!activeVariant || isOut) return;
    addItem({
      variantId: activeVariant.id,
      productId: product.id,
      productName: product.name,
      variantName: activeVariant.name,
      unitPrice,
      qty,
      imagePath: product.images[0] ?? null,
      maxStock: activeVariant.stock,
    });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 1800);
  }

  return (
    <div
      className="katalogin-tpl-root min-h-[100dvh] bg-[var(--surface)] pb-28 text-[var(--text-primary)]"
      style={themeTokens ? getTemplateCssVars(themeTokens) : undefined}
    >
      <div className="mx-auto max-w-md px-4 pt-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/s/${store.slug}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold"
          >
            <ArrowLeft size={15} weight="bold" />
            Kembali ke {store.name}
          </Link>
          {!store.isOpen && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              Sedang tutup
            </span>
          )}
        </div>

        <div className="mt-4 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
          <div className="aspect-square w-full bg-[var(--surface-muted)]">
            {product.images[selectedImageIndex] ? (
              <img
                src={product.images[selectedImageIndex]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-[var(--border-subtle)] p-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 ${
                    idx === selectedImageIndex
                      ? "border-[var(--accent)]"
                      : "border-transparent opacity-70"
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">{product.name}</h1>
              <p className="mt-1 font-mono text-xl font-bold text-[var(--accent)]">
                {formatRupiah(unitPrice)}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                stockBadge.status === "out"
                  ? "bg-red-500/15 text-red-600 dark:text-red-400"
                  : stockBadge.status === "low"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-[var(--accent-soft)] text-[var(--accent)]"
              }`}
            >
              {stockBadge.label}
            </span>
          </div>

          {product.description && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
              {product.description}
            </p>
          )}

          {showVariantPicker && (
            <div className="mt-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Pilih Varian
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const vBadge = getStockBadge(v.stock);
                  const selected = v.id === activeVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v.id)}
                      className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface)]"
                      } ${vBadge.status === "out" ? "opacity-55" : ""}`}
                    >
                      {v.name} {vBadge.status === "out" ? "(Habis)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <span className="text-sm font-semibold">Jumlah</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1 || isOut}
                aria-label="Kurangi jumlah"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] disabled:opacity-40"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center font-mono text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) =>
                    activeVariant?.stock !== null && activeVariant?.stock !== undefined
                      ? Math.min(activeVariant.stock, q + 1)
                      : q + 1
                  )
                }
                disabled={
                  isOut ||
                  (activeVariant?.stock !== null &&
                    activeVariant?.stock !== undefined &&
                    qty >= activeVariant.stock)
                }
                aria-label="Tambah jumlah"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={isOut || !store.isOpen}
              onClick={handleAddToCart}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {addedToast ? (
                <>
                  <CheckCircle size={18} weight="fill" />
                  Masuk ke Keranjang
                </>
              ) : (
                <>
                  <ShoppingCart size={18} weight="bold" />
                  {isOut
                    ? "Stok Habis"
                    : !store.isOpen
                    ? "Toko Sedang Tutup"
                    : "Tambah ke Keranjang"}
                </>
              )}
            </button>

            <a
              href={inquiryWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] text-sm font-semibold hover:bg-[var(--surface-muted)]"
            >
              <WhatsappLogo size={18} weight="fill" className="text-[var(--accent)]" />
              Tanya via WA
            </a>
          </div>
        </div>
      </div>

      <CartDrawer
        storeSlug={store.slug}
        isOpenStore={store.isOpen}
        minOrder={store.minOrder}
      />
    </div>
  );
}

export function ProductDetailView(props: ProductDetailProps) {
  return (
    <CartProvider storeId={props.store.id}>
      <ProductDetailInner {...props} />
    </CartProvider>
  );
}
