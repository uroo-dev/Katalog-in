import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { productInputSchema, slugifyProductName } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const products = await prisma.product.findMany({
      where: { storeId: auth.store.id },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    return okResponse({ products });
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
    const input = productInputSchema.parse(body);
    const storeId = auth.store.id;

    if (input.categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: input.categoryId, storeId },
        select: { id: true },
      });
      if (!cat) {
        throw new ApiError(400, "Kategori tidak ditemukan pada toko Anda");
      }
    }

    const baseSlug = slugifyProductName(input.name);
    let candidateSlug = baseSlug;
    let counter = 2;
    while (
      await prisma.product.findUnique({
        where: { storeId_slug: { storeId, slug: candidateSlug } },
        select: { id: true },
      })
    ) {
      candidateSlug = `${baseSlug.slice(0, 52)}-${counter++}`;
    }

    const product = await prisma.product.create({
      data: {
        storeId,
        categoryId: input.categoryId || null,
        name: input.name,
        slug: candidateSlug,
        description: input.description?.trim() || null,
        basePrice: input.basePrice,
        isActive: input.isActive,
        images: {
          create: input.imagePaths.map((imgPath, index) => ({
            path: imgPath,
            sortOrder: index,
          })),
        },
        variants: {
          create: input.variants.map((v, index) => ({
            name: v.name,
            sku: v.sku?.trim() || null,
            price: v.price ?? null,
            stock: v.stock === undefined ? null : v.stock,
            isActive: v.isActive ?? true,
            sortOrder: index,
          })),
        },
      },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    return okResponse({ product }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
