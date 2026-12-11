import Link from "next/link";
import { redirect } from "next/navigation";
import { WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { getCurrentUserWithStore } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah, formatWibDateTime } from "@/lib/format";

export const metadata = {
  title: "Order Masuk",
};

export default async function DashboardOrdersPage() {
  const auth = await getCurrentUserWithStore();
  if (!auth?.store) {
    redirect("/onboarding");
  }

  const orders = await prisma.order.findMany({
    where: { storeId: auth.store.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: true },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold">Order Masuk</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Menampilkan pesanan terbaru yang tercatat untuk toko Anda. (Kelola perubahan status penuh
          &amp; auto-kadaluarsa dijadwalkan di Milestone M2.)
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
          Belum ada order masuk. Bagikan link toko Anda di bio Instagram atau TikTok.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const chatHref = `https://wa.me/${order.buyerWa}?text=${encodeURIComponent(
              `Halo ${order.buyerName}, terima kasih sudah memesan di ${auth.store!.name} (Kode: ${order.code}).`
            )}`;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold">{order.code}</span>
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold capitalize text-[var(--accent)]">
                        {order.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {formatWibDateTime(order.createdAt)} · {order.buyerName} ({order.buyerWa})
                    </p>
                  </div>
                  <p className="font-mono text-base font-bold text-[var(--accent)]">
                    {formatRupiah(order.total)}
                  </p>
                </div>

                <ul className="mt-3 space-y-1 border-t border-[var(--border-subtle)] pt-3 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span>
                        {item.productName}
                        {item.variantName !== "Standar" ? ` (${item.variantName})` : ""} x
                        {item.qty}
                      </span>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {formatRupiah(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <span className="text-[var(--text-muted)]">
                    {order.fulfillment === "pickup"
                      ? "Ambil di tempat"
                      : `Dikirim ke: ${order.address || "-"}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/o/${order.code}`}
                      target="_blank"
                      className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 font-semibold hover:bg-[var(--surface-muted)]"
                    >
                      Lihat Status
                    </Link>
                    <a
                      href={chatHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                    >
                      <WhatsappLogo size={14} weight="fill" />
                      Chat Pembeli
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
