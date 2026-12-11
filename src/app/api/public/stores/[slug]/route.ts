import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolvePublicStoreOrRedirect } from "@/lib/store-url";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const resolved = await resolvePublicStoreOrRedirect(slug);

    if (resolved.type === "not_found") {
      throw new ApiError(404, "Toko tidak ditemukan");
    }

    if (resolved.type === "redirect") {
      return NextResponse.redirect(
        new URL(`/api/public/stores/${resolved.targetSlug}`, request.url),
        301
      );
    }

    const store = resolved.store;
    const [links, products] = await Promise.all([
      prisma.storeLink.findMany({
        where: { storeId: store.id, isVisible: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.product.findMany({
        where: { storeId: store.id, isActive: true },
        orderBy: { createdAt: "desc" },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
          variants: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      }),
    ]);

    return okResponse({
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        waNumber: store.waNumber,
        bio: store.bio,
        logoPath: store.logoPath,
        isOpen: store.isOpen,
        openHours: store.openHours,
        minOrder: store.minOrder,
      },
      links,
      products,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
