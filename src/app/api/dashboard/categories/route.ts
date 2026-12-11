import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { slugifyProductName } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(50),
});

export async function GET() {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const categories = await prisma.category.findMany({
      where: { storeId: auth.store.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    return okResponse({ categories });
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
    const { name } = createCategorySchema.parse(body);
    const storeId = auth.store.id;

    const baseSlug = slugifyProductName(name);
    let candidateSlug = baseSlug;
    let counter = 2;
    while (
      await prisma.category.findUnique({
        where: { storeId_slug: { storeId, slug: candidateSlug } },
        select: { id: true },
      })
    ) {
      candidateSlug = `${baseSlug.slice(0, 45)}-${counter++}`;
    }

    const maxSort = await prisma.category.aggregate({
      where: { storeId },
      _max: { sortOrder: true },
    });

    const category = await prisma.category.create({
      data: {
        storeId,
        name,
        slug: candidateSlug,
        sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
      },
    });

    return okResponse({ category }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
