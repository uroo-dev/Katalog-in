import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { LINK_TYPES, normalizeWaNumber, validateSafeHttpUrl } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

const patchLinkSchema = z.object({
  type: z.enum(LINK_TYPES).optional(),
  label: z.string().trim().min(1).max(60).optional(),
  url: z.string().trim().min(1).max(500).optional(),
  isVisible: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const { id } = await params;
    const existing = await prisma.storeLink.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new ApiError(404, "Link tidak ditemukan");
    }
    if (existing.storeId !== auth.store.id) {
      throw new ApiError(403, "Akses ditolak");
    }

    const body = await request.json();
    const input = patchLinkSchema.parse(body);

    const nextType = input.type ?? existing.type;
    let nextUrl = input.url;
    if (nextUrl !== undefined) {
      if (nextType === "wa" && /^[\d\s+-]+$/.test(nextUrl)) {
        nextUrl = `https://wa.me/${normalizeWaNumber(nextUrl)}`;
      } else {
        nextUrl = validateSafeHttpUrl(nextUrl);
      }
    }

    const updated = await prisma.storeLink.update({
      where: { id },
      data: {
        type: input.type ?? undefined,
        label: input.label ?? undefined,
        url: nextUrl ?? undefined,
        isVisible: input.isVisible ?? undefined,
      },
    });

    return okResponse({ link: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const { id } = await params;
    const existing = await prisma.storeLink.findUnique({
      where: { id },
      select: { id: true, storeId: true },
    });

    if (!existing) {
      throw new ApiError(404, "Link tidak ditemukan");
    }
    if (existing.storeId !== auth.store.id) {
      throw new ApiError(403, "Akses ditolak");
    }

    await prisma.storeLink.delete({ where: { id } });
    return okResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
