import type { Metadata } from "next";
import { formatRupiah } from "@/lib/format";

export function buildStoreMetadata(params: {
  store: {
    name: string;
    slug: string;
    bio: string | null;
    logoPath: string | null;
    metaTitle: string | null;
    metaDescription: string | null;
  };
  firstProductImagePath: string | null;
  baseUrl: string;
}): Metadata {
  const { store, firstProductImagePath, baseUrl } = params;
  const title = store.metaTitle || store.name;
  const description =
    store.metaDescription ||
    store.bio ||
    `Pesan produk dari ${store.name} langsung lewat WhatsApp.`;
  const relativeImg = store.logoPath || firstProductImagePath;
  const ogImageUrl = relativeImg
    ? relativeImg.startsWith("http")
      ? relativeImg
      : `${baseUrl}${relativeImg}`
    : `${baseUrl}/api/og-fallback?title=${encodeURIComponent(store.name)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${baseUrl}/s/${store.slug}`,
      images: [{ url: ogImageUrl }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export function buildProductMetadata(params: {
  storeName: string;
  productName: string;
  productDescription: string | null;
  basePrice: number;
  firstImagePath: string | null;
  baseUrl: string;
}): Metadata {
  const {
    storeName,
    productName,
    productDescription,
    basePrice,
    firstImagePath,
    baseUrl,
  } = params;

  const title = `${productName} - ${storeName}`;
  const description =
    productDescription?.slice(0, 140) ||
    `${productName} mulai ${formatRupiah(basePrice)}. Pesan via WhatsApp.`;
  const ogImageUrl = firstImagePath
    ? firstImagePath.startsWith("http")
      ? firstImagePath
      : `${baseUrl}${firstImagePath}`
    : `${baseUrl}/api/og-fallback?title=${encodeURIComponent(productName)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: ogImageUrl }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}
