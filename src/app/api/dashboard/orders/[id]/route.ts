import { prisma } from "@/lib/prisma";
import { getCurrentUserWithStore } from "@/lib/auth";
import { getOwnedOrderDetail, TenantForbiddenError } from "@/lib/tenant-orders";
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
    try {
      const order = await getOwnedOrderDetail(prisma, id, auth.store.id);
      return okResponse({ order });
    } catch (err) {
      if (err instanceof TenantForbiddenError) {
        throw new ApiError(err.statusCode, err.message);
      }
      throw err;
    }
  } catch (error) {
    return handleApiError(error);
  }
}
