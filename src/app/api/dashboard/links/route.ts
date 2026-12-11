import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { safeLinkSchema } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

const MAX_LINKS_PER_STORE = 10;

const reorderLinksSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(MAX_LINKS_PER_STORE),
});

export async function GET() {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const links = await prisma.storeLink.findMany({
      where: { storeId: auth.store.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return okResponse({ links });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const body = await request.json();
    const input = safeLinkSchema.parse(body);

    const storeId = auth.store.id;
    const link = await prisma.$transaction(async (tx) => {
      const currentCount = await tx.storeLink.count({
        where: { storeId },
      });

      if (currentCount >= MAX_LINKS_PER_STORE) {
        throw new ApiError(400, `Maksimal ${MAX_LINKS_PER_STORE} link per toko`);
      }

      const maxSort = await tx.storeLink.aggregate({
        where: { storeId },
        _max: { sortOrder: true },
      });

      return tx.storeLink.create({
        data: {
          storeId,
          type: input.type,
          label: input.label,
          url: input.url,
          isVisible: input.isVisible,
          sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
        },
      });
    });

    return okResponse({ link }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const body = await request.json();
    const { orderedIds } = reorderLinksSchema.parse(body);
    const storeId = auth.store.id;

    const existingLinks = await prisma.storeLink.findMany({
      where: { storeId },
      select: { id: true },
    });
    const ownSet = new Set(existingLinks.map((l) => l.id));

    for (const id of orderedIds) {
      if (!ownSet.has(id)) {
        throw new ApiError(403, "Terdapat link yang bukan milik toko Anda");
      }
    }

    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.storeLink.update({
          where: { id },
          data: { sortOrder: index },
        })
      )
    );

    const links = await prisma.storeLink.findMany({
      where: { storeId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return okResponse({ links });
  } catch (error) {
    return handleApiError(error);
  }
}
