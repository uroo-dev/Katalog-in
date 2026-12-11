import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LinkSimple, Package, Receipt } from "@phosphor-icons/react/dist/ssr";
import { getCurrentUserWithStore } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizePaymentInfo } from "@/lib/payment";
import { getAppBaseUrl } from "@/lib/store-url";
import { StoreQuickForm } from "@/components/dashboard/StoreQuickForm";
import { StoreQrGeneratorCard } from "@/components/dashboard/StoreQrGeneratorCard";
import { PaymentSettingsForm } from "@/components/dashboard/PaymentSettingsForm";

export const metadata = {
  title: "Dashboard Toko",
};

export default async function DashboardOverviewPage() {
  const auth = await getCurrentUserWithStore();
  if (!auth?.store) {
    redirect("/onboarding");
  }

  const store = auth.store;
  const reqHeaders = await headers();
  const baseUrl = getAppBaseUrl(reqHeaders);

  const [linkCount, productCount, waitingOrderCount] = await Promise.all([
    prisma.storeLink.count({ where: { storeId: store.id, isVisible: true } }),
    prisma.product.count({ where: { storeId: store.id, isActive: true } }),
    prisma.order.count({ where: { storeId: store.id, status: "menunggu" } }),
  ]);

  const openHoursSummary =
    store.openHours &&
    typeof store.openHours === "object" &&
    "summary" in store.openHours &&
    typeof (store.openHours as { summary?: unknown }).summary === "string"
      ? ((store.openHours as { summary: string }).summary || "")
      : "";

  const paymentInfo = normalizePaymentInfo(store.paymentInfo);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/dashboard/links"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 hover:border-[var(--accent)]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text-muted)]">Bio Link Aktif</span>
            <LinkSimple size={20} className="text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold">{linkCount} / 10</p>
        </Link>

        <Link
          href="/dashboard/products"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 hover:border-[var(--accent)]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text-muted)]">Produk Aktif</span>
            <Package size={20} className="text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold">{productCount}</p>
        </Link>

        <Link
          href="/dashboard/orders"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 hover:border-[var(--accent)]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text-muted)]">Order Menunggu</span>
            <Receipt size={20} className="text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold">{waitingOrderCount}</p>
        </Link>
      </div>

      <StoreQrGeneratorCard storeSlug={store.slug} initialBaseUrl={baseUrl} />

      <PaymentSettingsForm initialPayment={paymentInfo} />

      <StoreQuickForm
        initialStore={{
          name: store.name,
          slug: store.slug,
          waNumber: store.waNumber,
          bio: store.bio,
          logoPath: store.logoPath,
          isOpen: store.isOpen,
          minOrder: store.minOrder,
          openHoursSummary,
        }}
      />
    </div>
  );
}
