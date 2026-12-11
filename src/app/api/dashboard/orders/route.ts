import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore } from "@/lib/auth";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const orders = await prisma.order.findMany({
      where: { storeId: auth.store.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        items: true,
      },
    });

    return okResponse({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}
