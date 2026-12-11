"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bank,
  CaretDown,
  Clock,
  Globe,
  InstagramLogo,
  LinkSimple,
  ShoppingBag,
  Storefront,
  TiktokLogo,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { CartProvider } from "@/components/storefront/CartProvider";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { PaymentInstructionsCard } from "@/components/storefront/PaymentInstructionsCard";
import { formatRupiah } from "@/lib/format";
import { getStockBadge } from "@/lib/whatsapp";
import type { StorePaymentInfo } from "@/lib/payment";
import {
  DEFAULT_TEMPLATE,
  getRadiusClass,
  getTemplateCssVars,
  type StoreTemplateConfig,
  type TemplateSegment,
} from "@/lib/template-presets";

export interface PublicStorefrontProps {
  store: {
    id: string;
    name: string;
    slug: string;
    bio: string | null;
    logoPath: string | null;
    isOpen: boolean;
    minOrder: number;
    openHoursSummary: string | null;
    paymentInfo?: StorePaymentInfo;
  };
  links: Array<{
    id: string;
    type: string;
    label: string;
    url: string;
  }>;
  products: Array<{
    id: string;
    name: string;
    slug: string;
    basePrice: number;
    imagePath: string | null;
    variants: Array<{
      id: string;
      name: string;
      price: number | null;
      stock: number | null;
    }>;
  }>;
  template?: StoreTemplateConfig;
  customSegments?: TemplateSegment[] | null;
  previewMode?: boolean;
}

function renderLinkIcon(type: string) {
  switch (type) {
    case "wa":
      return <WhatsappLogo size={18} weight="duotone" className="text-[var(--accent)]" />;
    case "instagram":
      return <InstagramLogo size={18} weight="duotone" className="text-[var(--accent)]" />;
    case "tiktok":
      return <TiktokLogo size={18} weight="duotone" className="text-[var(--accent)]" />;
    case "shopee":
    case "tokopedia":
      return <ShoppingBag size={18} weight="duotone" className="text-[var(--accent)]" />;
    case "website":
      return <Globe size={18} weight="duotone" className="text-[var(--accent)]" />;
    default:
      return <LinkSimple size={18} weight="duotone" className="text-[var(--accent)]" />;
  }
}

export function StorefrontView({
  store,
  links,
  products,
  template,
  customSegments,
  previewMode = false,
}: PublicStorefrontProps) {
  const [showPayment, setShowPayment] = useState(false);
  const tpl = template ?? DEFAULT_TEMPLATE;
  const tokens = tpl.tokens;
  const radiusClass = getRadiusClass(tokens.cardRadius);
  const rootStyle = getTemplateCssVars(tokens);
  const linkClassName =
    tokens.linkStyle === "pill"
      ? "rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] hover:border-[var(--accent)]/50"
      : tokens.linkStyle === "outline"
      ? `${radiusClass} border-2 border-[var(--border-subtle)] bg-transparent hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)]`
      : `${radiusClass} border border-[var(--border-subtle)] bg-[var(--surface-elevated)] hover:border-[var(--accent)]/50`;

  const payment = store.paymentInfo;
  const hasPaymentMethods = Boolean(
    payment &&
      (payment.accounts.length > 0 || payment.qrisCode || payment.qrisPath)
  );
  const paymentBadges: string[] = [];
  if (payment) {
    for (const acc of payment.accounts) {
      if (!paymentBadges.includes(acc.bank)) paymentBadges.push(acc.bank);
    }
    if ((payment.qrisCode || payment.qrisPath) && !paymentBadges.includes("QRIS")) {
      paymentBadges.push("QRIS");
    }
  }

  const defaultHeaderSection = (
    <header
      className={`${radiusClass} border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 ${
        tokens.heroAlign === "left" ? "text-left" : "text-center"
      }`}
    >
      <div
        className={`flex h-20 w-20 items-center justify-center overflow-hidden ${radiusClass} border border-[var(--border-subtle)] bg-[var(--surface)] ${
          tokens.heroAlign === "left" ? "" : "mx-auto"
        }`}
      >
        {store.logoPath ? (
          <img
            src={store.logoPath}
            alt={store.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <Storefront size={32} className="text-[var(--accent)]" />
        )}
      </div>

      <h1 className="mt-3 text-xl font-extrabold tracking-tight">{store.name}</h1>

      {store.bio && (
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
          {store.bio}
        </p>
      )}

      <div
        className={`mt-3 flex flex-wrap items-center gap-2 text-xs ${
          tokens.heroAlign === "left" ? "justify-start" : "justify-center"
        }`}
      >
        <span
          className={`rounded-full px-2.5 py-0.5 font-semibold ${
            store.isOpen
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
          }`}
        >
          {store.isOpen ? "Buka" : "Sedang tutup"}
        </span>
        {store.openHoursSummary && (
          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            <Clock size={13} />
            {store.openHoursSummary}
          </span>
        )}
      </div>
    </header>
  );

  const linksSection =
    links.length > 0 ? (
      <section aria-label="Tautan Toko" className="mt-5 space-y-2.5">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (previewMode) e.preventDefault();
            }}
            className={`flex min-h-[48px] items-center justify-between gap-3 px-4 py-3 text-sm font-semibold transition-colors ${linkClassName}`}
          >
            <span className="flex min-w-0 items-center gap-3">
              {renderLinkIcon(link.type)}
              <span className="truncate">{link.label}</span>
            </span>
            <ArrowRight size={16} className="shrink-0 text-[var(--text-muted)]" />
          </a>
        ))}
      </section>
    ) : null;

  const catalogSection = (
    <section aria-label="Katalog Produk" className="mt-7">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Katalog Produk</h2>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {products.length} produk
        </span>
      </div>

      {products.length === 0 ? (
        <div
          className={`mt-3 ${radiusClass} border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-muted)]`}
        >
          Belum ada produk di katalog toko ini.
        </div>
      ) : (
        <div
          className={`mt-3 grid gap-3 ${
            tokens.catalogLayout === "list" ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {products.map((product) => {
            const prices = product.variants.map((v) => v.price ?? product.basePrice);
            const minPrice = prices.length > 0 ? Math.min(...prices) : product.basePrice;
            const aggregateStock = product.variants.some((v) => v.stock === null)
              ? null
              : product.variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
            const badge = getStockBadge(aggregateStock);
            const isList = tokens.catalogLayout === "list";

            return (
              <Link
                key={product.id}
                href={`/s/${store.slug}/p/${product.slug}`}
                onClick={(e) => {
                  if (previewMode) e.preventDefault();
                }}
                className={`group flex overflow-hidden ${radiusClass} border border-[var(--border-subtle)] bg-[var(--surface-elevated)] transition-colors hover:border-[var(--accent)]/60 ${
                  isList ? "flex-row items-stretch" : "flex-col"
                }`}
              >
                <div
                  className={`overflow-hidden bg-[var(--surface-muted)] ${
                    isList ? "h-28 w-28 shrink-0" : "aspect-square w-full"
                  }`}
                >
                  {product.imagePath ? (
                    <img
                      src={product.imagePath}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
                      {product.name}
                    </h3>
                    <p className="mt-1 font-mono text-sm font-bold text-[var(--accent)]">
                      {formatRupiah(minPrice)}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        badge.status === "out"
                          ? "bg-red-500/15 text-red-600 dark:text-red-400"
                          : badge.status === "low"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-[var(--accent-soft)] text-[var(--accent)]"
                      }`}
                    >
                      {badge.label}
                    </span>
                    {product.variants.length > 1 && (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {product.variants.length} varian
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );

  const paymentSection =
    hasPaymentMethods && payment ? (
      <section aria-label="Metode Pembayaran" className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={() => setShowPayment((v) => !v)}
          className={`flex w-full items-center justify-between gap-3 ${radiusClass} border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-3 text-left text-xs font-semibold hover:border-[var(--accent)]/50`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Bank size={16} className="shrink-0 text-[var(--accent)]" />
            <span className="truncate">
              Metode Pembayaran: {paymentBadges.join(", ")}
            </span>
          </span>
          <CaretDown
            size={15}
            className={`shrink-0 text-[var(--text-muted)] transition-transform ${
              showPayment ? "rotate-180" : ""
            }`}
          />
        </button>
        {showPayment && (
          <PaymentInstructionsCard storeName={store.name} payment={payment} />
        )}
      </section>
    ) : null;

  return (
    <CartProvider storeId={previewMode ? `preview-${store.id}` : store.id}>
      <div
        className={`katalogin-tpl-root bg-[var(--surface)] text-[var(--text-primary)] ${
          previewMode ? "min-h-full pb-10" : "min-h-[100dvh] pb-24"
        }`}
        style={rootStyle}
      >
        {tpl.customCss && (
          <style dangerouslySetInnerHTML={{ __html: tpl.customCss }} />
        )}
        <div className="mx-auto max-w-md px-4 pt-6 sm:pt-8">
          {!store.isOpen && (
            <div
              className={`mb-4 ${radiusClass} border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-center text-sm font-bold text-amber-800 dark:text-amber-200`}
            >
              Sedang tutup - Katalog tetap dapat dilihat, pemesanan dibuka kembali nanti.
            </div>
          )}

          {customSegments && customSegments.length > 0 ? (
            <div className="space-y-4">
              {customSegments.map((segment, index) => {
                if (segment.type === "html") {
                  return (
                    <div
                      key={`html-${index}`}
                      className="katalogin-custom-html"
                      dangerouslySetInnerHTML={{ __html: segment.content }}
                    />
                  );
                }
                if (segment.type === "links") {
                  return <div key={`links-${index}`}>{linksSection}</div>;
                }
                if (segment.type === "catalog") {
                  return <div key={`catalog-${index}`}>{catalogSection}</div>;
                }
                return <div key={`payment-${index}`}>{paymentSection}</div>;
              })}
            </div>
          ) : (
            <>
              {defaultHeaderSection}
              {linksSection}
              {catalogSection}
              {paymentSection}
            </>
          )}

          <footer className="mt-10 pb-6 text-center text-xs text-[var(--text-muted)]">
            <p>
              Dibuat dengan{" "}
              <Link href="/" className="font-semibold text-[var(--text-primary)] hover:underline">
                Katalogin
              </Link>{" "}
              ·{" "}
              <Link href="/privasi" className="hover:underline">
                Privasi
              </Link>
            </p>
          </footer>
        </div>

        {!previewMode && (
          <CartDrawer
            storeSlug={store.slug}
            isOpenStore={store.isOpen}
            minOrder={store.minOrder}
          />
        )}
      </div>
    </CartProvider>
  );
}
