import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { onboardingSchema } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth) {
      throw new ApiError(401, "Silakan login terlebih dahulu");
    }

    if (auth.store) {
      throw new ApiError(409, "Akun ini sudah memiliki toko aktif");
    }

    const body = await request.json();
    const input = onboardingSchema.parse(body);

    const [existingStore, existingRedirect] = await Promise.all([
      prisma.store.findUnique({ where: { slug: input.slug }, select: { id: true } }),
      prisma.storeSlugRedirect.findUnique({ where: { oldSlug: input.slug }, select: { id: true } }),
    ]);

    if (existingStore || existingRedirect) {
      throw new ApiError(409, "Slug toko sudah digunakan, silakan pilih slug lain");
    }

    const store = await prisma.store.create({
      data: {
        ownerId: auth.user.id,
        name: input.name,
        slug: input.slug,
        waNumber: input.waNumber,
        bio: input.bio || null,
        logoPath: input.logoPath || null,
        openHours: input.openHours ?? undefined,
      },
    });

    return okResponse({ store }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
