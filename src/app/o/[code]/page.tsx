import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/prisma";
import {
  formatRupiah,
  formatWibDateTime,
  maskBuyerName,
  maskWaNumber,
} from "@/lib/format";
import { buildCheckoutWhatsAppUrl } from "@/lib/whatsapp";
import { getAppBaseUrl } from "@/lib/store-url";
import { normalizePaymentInfo } from "@/lib/payment";
import { PaymentInstructionsCard } from "@/components/storefront/PaymentInstructionsCard";
import type { FulfillmentType } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Status Pesanan",
};

export default async function PublicOrderStatusPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const order = await prisma.order.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      items: true,
      store: {
        select: {
          name: true,
          slug: true,
          waNumber: true,
          paymentInfo: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const reqHeaders = await headers();
  const baseUrl = getAppBaseUrl(reqHeaders);
  const statusUrl = `${baseUrl}/o/${order.code}`;

  const waUrl = buildCheckoutWhatsAppUrl({
    storeName: order.store.name,
    storeWaNumber: order.store.waNumber,
    items: order.items.map((item) => ({
      productName: item.productName,
      variantName: item.variantName,
      qty: item.qty,
      lineTotal: item.lineTotal,
    })),
    total: order.total,
    buyerName: maskBuyerName(order.buyerName),
    fulfillment: order.fulfillment as FulfillmentType,
    address: order.fulfillment === "delivery" ? "(Sesuai detail pesanan)" : null,
    note: order.note,
    orderCode: order.code,
    statusUrl,
  });

  const payment = normalizePaymentInfo(order.store.paymentInfo);

  return (
    <main className="min-h-[100dvh] bg-[var(--surface)] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-md space-y-4">
        <Link
          href={`/s/${order.store.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={16} weight="bold" />
          Kembali ke {order.store.name}
        </Link>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">Kode Pesanan</p>
              <h1 className="mt-0.5 font-mono text-xl font-bold tracking-wider">
                {order.code}
              </h1>
            </div>
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold capitalize text-[var(--accent)]">
              {order.status}
            </span>
          </div>

          <div className="mt-4 space-y-1 text-xs text-[var(--text-muted)]">
            <p>
              Pemesan: <strong className="text-[var(--text-primary)]">{maskBuyerName(order.buyerName)}</strong>{" "}
              ({maskWaNumber(order.buyerWa)})
            </p>
            <p>
              Metode:{" "}
              {order.fulfillment === "pickup" ? "Ambil di tempat" : "Dikirim (kurir)"}
            </p>
            <p className="inline-flex items-center gap-1">
              <Clock size={13} />
              Batas konfirmasi: {formatWibDateTime(order.expiresAt)}
            </p>
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
              Ringkasan Pesanan
            </h2>
            <ul className="mt-2.5 space-y-2 text-sm">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-2">
                  <span>
                    {item.productName}
                    {item.variantName !== "Standar" ? ` (${item.variantName})` : ""} x
                    {item.qty}
                  </span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <span className="text-sm font-bold">Total</span>
              <span className="font-mono text-lg font-extrabold text-[var(--accent)]">
                {formatRupiah(order.total)}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <WhatsappLogo size={20} weight="fill" />
              Kirim Ulang ke WhatsApp Penjual
            </a>
            <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
              Tekan tombol kirim di aplikasi WhatsApp agar penjual segera memproses pesanan Anda.
            </p>
          </div>
        </section>

        <PaymentInstructionsCard
          storeName={order.store.name}
          payment={payment}
        />
      </div>
    </main>
  );
}
