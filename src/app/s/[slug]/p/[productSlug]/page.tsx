import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAppBaseUrl, resolvePublicStoreOrRedirect } from "@/lib/store-url";
import { buildProductMetadata } from "@/lib/metadata";
import { normalizeStoreTemplate } from "@/lib/template";
import { ProductDetailView } from "@/components/storefront/ProductDetailView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const resolved = await resolvePublicStoreOrRedirect(slug);
  if (resolved.type !== "store") return { title: "Produk Tidak Ditemukan" };

  const product = await prisma.product.findUnique({
    where: {
      storeId_slug: {
        storeId: resolved.store.id,
        slug: productSlug.toLowerCase(),
      },
    },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  if (!product || !product.isActive) return { title: "Produk Tidak Ditemukan" };

  const reqHeaders = await headers();
  const baseUrl = getAppBaseUrl(reqHeaders);

  return buildProductMetadata({
    storeName: resolved.store.name,
    productName: product.name,
    productDescription: product.description,
    basePrice: product.basePrice,
    firstImagePath: product.images[0]?.path ?? null,
    baseUrl,
  });
}

export default async function PublicProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>;
}) {
  const { slug, productSlug } = await params;
  const resolved = await resolvePublicStoreOrRedirect(slug);

  if (resolved.type === "redirect") {
    permanentRedirect(`/s/${resolved.targetSlug}/p/${productSlug}`);
  }
  if (resolved.type === "not_found") {
    notFound();
  }

  const store = resolved.store;
  const product = await prisma.product.findUnique({
    where: {
      storeId_slug: {
        storeId: store.id,
        slug: productSlug.toLowerCase(),
      },
    },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!product || !product.isActive) {
    notFound();
  }

  const reqHeaders = await headers();
  const baseUrl = getAppBaseUrl(reqHeaders);
  const productAbsoluteUrl = `${baseUrl}/s/${store.slug}/p/${product.slug}`;
  const template = normalizeStoreTemplate(store.themeConfig);

  return (
    <ProductDetailView
      store={{
        id: store.id,
        name: store.name,
        slug: store.slug,
        waNumber: store.waNumber,
        isOpen: store.isOpen,
        minOrder: store.minOrder,
      }}
      product={{
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        basePrice: product.basePrice,
        images: product.images.map((img) => img.path),
        variants: product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          price: v.price,
          stock: v.stock,
        })),
      }}
      productAbsoluteUrl={productAbsoluteUrl}
      themeTokens={template.tokens}
    />
  );
}
