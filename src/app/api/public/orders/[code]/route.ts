import { prisma } from "@/lib/prisma";
import { maskBuyerName, maskWaNumber } from "@/lib/format";
import { buildCheckoutWhatsAppUrl } from "@/lib/whatsapp";
import { getAppBaseUrl } from "@/lib/store-url";
import { normalizePaymentInfo } from "@/lib/payment";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";
import type { FulfillmentType } from "@/lib/validators";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const order = await prisma.order.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        items: true,
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            waNumber: true,
            logoPath: true,
            paymentInfo: true,
          },
        },
      },
    });

    if (!order) {
      throw new ApiError(404, "Pesanan tidak ditemukan");
    }

    const baseUrl = getAppBaseUrl(request.headers);
    const statusUrl = `${baseUrl}/o/${order.code}`;
    const waUrl = buildCheckoutWhatsAppUrl({
      storeName: order.store.name,
      storeWaNumber: order.store.waNumber,
      items: order.items.map((item) => ({
        productName: item.productName,
        variantName: item.variantName,
        qty: item.qty,
        lineTotal: item.lineTotal,
      })),
      total: order.total,
      buyerName: maskBuyerName(order.buyerName),
      fulfillment: order.fulfillment as FulfillmentType,
      address: order.fulfillment === "delivery" ? "(Sesuai chat konfirmasi)" : null,
      note: order.note,
      orderCode: order.code,
      statusUrl,
    });

    return okResponse({
      order: {
        code: order.code,
        seqNo: order.seqNo,
        status: order.status,
        buyerLabel: maskBuyerName(order.buyerName),
        buyerWaMasked: maskWaNumber(order.buyerWa),
        fulfillment: order.fulfillment,
        note: order.note,
        subtotal: order.subtotal,
        total: order.total,
        expiresAt: order.expiresAt,
        createdAt: order.createdAt,
        items: order.items,
      },
      store: {
        ...order.store,
        paymentInfo: normalizePaymentInfo(order.store.paymentInfo),
      },
      waUrl,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
