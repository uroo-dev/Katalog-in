import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAppBaseUrl, resolvePublicStoreOrRedirect } from "@/lib/store-url";
import { buildStoreMetadata } from "@/lib/metadata";
import { normalizePaymentInfo } from "@/lib/payment";
import { buildTemplateSegments, normalizeStoreTemplate } from "@/lib/template";
import { StorefrontView } from "@/components/storefront/StorefrontView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublicStoreOrRedirect(slug);
  if (resolved.type !== "store") {
    return { title: "Toko Tidak Ditemukan" };
  }

  const store = resolved.store;
  const reqHeaders = await headers();
  const baseUrl = getAppBaseUrl(reqHeaders);

  const firstProductImg = await prisma.productImage.findFirst({
    where: { product: { storeId: store.id, isActive: true } },
    orderBy: { sortOrder: "asc" },
    select: { path: true },
  });

  return buildStoreMetadata({
    store,
    firstProductImagePath: firstProductImg?.path ?? null,
    baseUrl,
  });
}

export default async function PublicStorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await resolvePublicStoreOrRedirect(slug);

  if (resolved.type === "redirect") {
    permanentRedirect(`/s/${resolved.targetSlug}`);
  }
  if (resolved.type === "not_found") {
    notFound();
  }

  const store = resolved.store;
  const [links, products] = await Promise.all([
    prisma.storeLink.findMany({
      where: { storeId: store.id, isVisible: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        type: true,
        label: true,
        url: true,
      },
    }),
    prisma.product.findMany({
      where: { storeId: store.id, isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            price: true,
            stock: true,
          },
        },
      },
    }),
  ]);

  const openHoursSummary =
    store.openHours &&
    typeof store.openHours === "object" &&
    "summary" in store.openHours &&
    typeof (store.openHours as { summary?: unknown }).summary === "string"
      ? (store.openHours as { summary: string }).summary
      : null;

  const paymentInfo = normalizePaymentInfo(store.paymentInfo);
  const template = normalizeStoreTemplate(store.themeConfig);
  const customSegments = template.htmlLayout
    ? buildTemplateSegments(template.htmlLayout, {
        name: store.name,
        slug: store.slug,
        bio: store.bio,
        logoPath: store.logoPath,
        isOpen: store.isOpen,
        openHoursSummary,
      })
    : null;

  return (
    <StorefrontView
      store={{
        id: store.id,
        name: store.name,
        slug: store.slug,
        bio: store.bio,
        logoPath: store.logoPath,
        isOpen: store.isOpen,
        minOrder: store.minOrder,
        openHoursSummary,
        paymentInfo,
      }}
      links={links}
      products={products.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        basePrice: p.basePrice,
        imagePath: p.images[0]?.path ?? null,
        variants: p.variants,
      }))}
      template={template}
      customSegments={customSegments}
    />
  );
}
