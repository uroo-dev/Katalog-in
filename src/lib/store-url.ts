import { prisma } from "@/lib/prisma";

/**
 * Resolves the active store for a public slug or returns a redirect slug when an old slug is visited (PRD F-A3).
 */
export async function resolvePublicStoreOrRedirect(slug: string) {
  const normalized = slug.toLowerCase();

  const store = await prisma.store.findUnique({
    where: { slug: normalized },
  });

  if (store) {
    return { type: "store" as const, store };
  }

  const redirectRecord = await prisma.storeSlugRedirect.findUnique({
    where: { oldSlug: normalized },
    include: {
      store: {
        select: { slug: true },
      },
    },
  });

  if (redirectRecord) {
    return {
      type: "redirect" as const,
      targetSlug: redirectRecord.store.slug,
    };
  }

  return { type: "not_found" as const };
}

export function getAppBaseUrl(requestHeaders?: Headers): string {
  if (requestHeaders) {
    const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") || "http";
    if (host) return `${proto}://${host}`;
  }
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}
