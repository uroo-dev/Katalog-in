import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { normalizePaymentInfo } from "@/lib/payment";
import { prisma } from "@/lib/prisma";
import { buildTemplateSegments, normalizeStoreTemplate } from "@/lib/template";
import { TemplateManager } from "@/components/dashboard/TemplateManager";

export const metadata = {
  title: "Tampilan & Template",
};

export default async function DashboardTemplatePage() {
  const auth = await getCurrentUserWithStore();
  if (!auth?.store) {
    redirect("/onboarding");
  }

  const store = auth.store;
  const openHoursSummary =
    store.openHours &&
    typeof store.openHours === "object" &&
    "summary" in store.openHours &&
    typeof (store.openHours as { summary?: unknown }).summary === "string"
      ? ((store.openHours as { summary: string }).summary || null)
      : null;

  const [links, products] = await Promise.all([
    prisma.storeLink.findMany({
      where: { storeId: store.id, isVisible: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, type: true, label: true, url: true },
    }),
    prisma.product.findMany({
      where: { storeId: store.id, isActive: true },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, price: true, stock: true },
        },
      },
    }),
  ]);

  const initialTemplate = normalizeStoreTemplate(store.themeConfig);
  const initialSegments = initialTemplate.htmlLayout
    ? buildTemplateSegments(initialTemplate.htmlLayout, {
        name: store.name,
        slug: store.slug,
        bio: store.bio,
        logoPath: store.logoPath,
        isOpen: store.isOpen,
        openHoursSummary,
      })
    : null;

  const usingSampleFallback = links.length === 0 && products.length === 0;
  const sampleLinks =
    links.length > 0
      ? links
      : usingSampleFallback
      ? [
          {
            id: "preview-link-1",
            type: "wa",
            label: "Chat Admin via WhatsApp",
            url: `https://wa.me/${store.waNumber}`,
          },
          {
            id: "preview-link-2",
            type: "instagram",
            label: "Instagram Resmi",
            url: "https://instagram.com",
          },
        ]
      : [];

  const sampleProducts =
    products.length > 0
      ? products.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          basePrice: p.basePrice,
          imagePath: p.images[0]?.path ?? null,
          variants: p.variants,
        }))
      : usingSampleFallback
      ? [
          {
            id: "preview-prod-1",
            name: "Produk Unggulan 1",
            slug: "produk-1",
            basePrice: 35000,
            imagePath: null,
            variants: [{ id: "pv-1", name: "Reguler", price: 35000, stock: 8 }],
          },
          {
            id: "preview-prod-2",
            name: "Paket Bundling Hemat",
            slug: "produk-2",
            basePrice: 75000,
            imagePath: null,
            variants: [{ id: "pv-2", name: "Isi 2", price: 75000, stock: 3 }],
          },
        ]
      : [];

  return (
    <TemplateManager
      initialTemplate={initialTemplate}
      initialSegments={initialSegments}
      storePreview={{
        id: store.id,
        name: store.name,
        slug: store.slug,
        bio: store.bio,
        logoPath: store.logoPath,
        isOpen: store.isOpen,
        minOrder: store.minOrder,
        openHoursSummary,
        paymentInfo: normalizePaymentInfo(store.paymentInfo),
      }}
      sampleLinks={sampleLinks}
      sampleProducts={sampleProducts}
      usingSampleFallback={usingSampleFallback}
    />
  );
}
