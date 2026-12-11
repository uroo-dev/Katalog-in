import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { productInputSchema } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!product) throw new ApiError(404, "Produk tidak ditemukan");
    if (product.storeId !== auth.store.id) throw new ApiError(403, "Akses ditolak");

    return okResponse({ product });
  } catch (error) {
    return handleApiError(error);
  }
}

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
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: { select: { id: true } } },
    });

    if (!existing) throw new ApiError(404, "Produk tidak ditemukan");
    if (existing.storeId !== auth.store.id) throw new ApiError(403, "Akses ditolak");

    const body = await request.json();
    const input = productInputSchema.parse(body);

    if (input.categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: input.categoryId, storeId: auth.store.id },
        select: { id: true },
      });
      if (!cat) {
        throw new ApiError(400, "Kategori tidak ditemukan pada toko Anda");
      }
    }

    const existingVariantIds = new Set(existing.variants.map((v) => v.id));
    const incomingExistingIds = new Set(
      input.variants.map((v) => v.id).filter((vId): vId is string => Boolean(vId))
    );
    const toDeleteVariantIds = Array.from(existingVariantIds).filter(
      (vId) => !incomingExistingIds.has(vId)
    );

    const updated = await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({
        where: { productId: id },
      });

      if (toDeleteVariantIds.length > 0) {
        await tx.variant.deleteMany({
          where: {
            id: { in: toDeleteVariantIds },
            productId: id,
          },
        });
      }

      for (let index = 0; index < input.variants.length; index++) {
        const v = input.variants[index];
        if (v.id && existingVariantIds.has(v.id)) {
          await tx.variant.update({
            where: { id: v.id },
            data: {
              name: v.name,
              sku: v.sku?.trim() || null,
              price: v.price ?? null,
              stock: v.stock === undefined ? null : v.stock,
              isActive: v.isActive ?? true,
              sortOrder: index,
            },
          });
        } else {
          await tx.variant.create({
            data: {
              productId: id,
              name: v.name,
              sku: v.sku?.trim() || null,
              price: v.price ?? null,
              stock: v.stock === undefined ? null : v.stock,
              isActive: v.isActive ?? true,
              sortOrder: index,
            },
          });
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          categoryId: input.categoryId || null,
          name: input.name,
          description: input.description?.trim() || null,
          basePrice: input.basePrice,
          isActive: input.isActive,
          images: {
            create: input.imagePaths.map((imgPath, index) => ({
              path: imgPath,
              sortOrder: index,
            })),
          },
        },
        include: {
          category: { select: { id: true, name: true } },
          images: { orderBy: { sortOrder: "asc" } },
          variants: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    return okResponse({ product: updated });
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
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, storeId: true },
    });

    if (!existing) throw new ApiError(404, "Produk tidak ditemukan");
    if (existing.storeId !== auth.store.id) throw new ApiError(403, "Akses ditolak");

    await prisma.product.delete({ where: { id } });
    return okResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
