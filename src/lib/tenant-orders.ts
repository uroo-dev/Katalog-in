import type { PrismaClient } from "@prisma/client";

export class TenantForbiddenError extends Error {
  constructor(
    public statusCode: 403 | 404,
    message: string
  ) {
    super(message);
    this.name = "TenantForbiddenError";
  }
}

/**
 * Loads an order strictly scoped to the authenticated owner's store (PRD NF-4, AC-6).
 */
export async function getOwnedOrderDetail(
  db: PrismaClient,
  orderId: string,
  ownedStoreId: string
) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      statusLogs: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) {
    throw new TenantForbiddenError(404, "Order tidak ditemukan");
  }

  if (order.storeId !== ownedStoreId) {
    throw new TenantForbiddenError(403, "Anda tidak memiliki akses ke order toko lain");
  }

  return order;
}
