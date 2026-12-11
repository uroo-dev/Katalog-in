import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { storeUpdateSchema } from "@/lib/validators";
import { normalizeStoreTemplate } from "@/lib/template";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) {
      throw new ApiError(401, "Silakan login terlebih dahulu");
    }
    if (!auth.store) {
      throw new ApiError(404, "Toko belum dibuat");
    }
    return okResponse({ store: auth.store });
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
    if (!auth) {
      throw new ApiError(401, "Silakan login terlebih dahulu");
    }
    if (!auth.store) {
      throw new ApiError(404, "Toko belum dibuat");
    }

    const body = await request.json();
    const input = storeUpdateSchema.parse(body);
    const currentStore = auth.store;

    const updated = await prisma.$transaction(async (tx) => {
      if (input.slug && input.slug !== currentStore.slug) {
        const conflictStore = await tx.store.findFirst({
          where: {
            slug: input.slug,
            id: { not: currentStore.id },
          },
          select: { id: true },
        });
        if (conflictStore) {
          throw new ApiError(409, "Slug sudah dipakai toko lain");
        }

        const conflictRedirect = await tx.storeSlugRedirect.findFirst({
          where: {
            oldSlug: input.slug,
            storeId: { not: currentStore.id },
          },
          select: { id: true },
        });
        if (conflictRedirect) {
          throw new ApiError(409, "Slug pernah dipakai toko lain");
        }

        // Remove redirect entry if reverting back to own previous slug to prevent loops
        await tx.storeSlugRedirect.deleteMany({
          where: {
            storeId: currentStore.id,
            oldSlug: input.slug,
          },
        });

        // Save old slug for HTTP 301 redirect (PRD F-A3)
        await tx.storeSlugRedirect.upsert({
          where: { oldSlug: currentStore.slug },
          update: { storeId: currentStore.id },
          create: {
            storeId: currentStore.id,
            oldSlug: currentStore.slug,
          },
        });
      }

      return tx.store.update({
        where: { id: currentStore.id },
        data: {
          name: input.name ?? undefined,
          slug: input.slug ?? undefined,
          waNumber: input.waNumber ?? undefined,
          bio: input.bio !== undefined ? input.bio || null : undefined,
          logoPath: input.logoPath !== undefined ? input.logoPath : undefined,
          isOpen: input.isOpen ?? undefined,
          minOrder: input.minOrder ?? undefined,
          openHours:
            input.openHours === undefined
              ? undefined
              : input.openHours === null
              ? Prisma.DbNull
              : input.openHours,
          paymentInfo:
            input.paymentInfo === undefined
              ? undefined
              : input.paymentInfo === null
              ? Prisma.DbNull
              : {
                  accounts: input.paymentInfo.accounts,
                  qrisCode: input.paymentInfo.qrisCode || null,
                  qrisPath: input.paymentInfo.qrisPath || null,
                  note: input.paymentInfo.note || null,
                },
          themeConfig:
            input.themeConfig === undefined
              ? undefined
              : input.themeConfig === null
              ? Prisma.DbNull
              : (normalizeStoreTemplate(input.themeConfig) as unknown as Prisma.InputJsonValue),
        },
      });
    });

    return okResponse({ store: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
