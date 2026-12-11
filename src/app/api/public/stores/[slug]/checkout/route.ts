import { prisma } from "@/lib/prisma";
import { executeCheckout } from "@/lib/checkout";
import { checkoutSchema } from "@/lib/validators";
import { buildCheckoutWhatsAppUrl } from "@/lib/whatsapp";
import { getAppBaseUrl } from "@/lib/store-url";
import { handleApiError, okResponse } from "@/lib/api-response";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();
    const input = checkoutSchema.parse(body);

    const result = await executeCheckout(prisma, {
      storeSlug: slug.toLowerCase(),
      idempotencyKey: input.idempotencyKey,
      buyerName: input.buyerName,
      buyerWa: input.buyerWa,
      fulfillment: input.fulfillment,
      address: input.address,
      note: input.note,
      items: input.items,
    });

    const baseUrl = getAppBaseUrl(request.headers);
    const statusPath = `/o/${result.order.code}`;
    const statusUrl = `${baseUrl}${statusPath}`;

    const waUrl = buildCheckoutWhatsAppUrl({
      storeName: result.store.name,
      storeWaNumber: result.store.waNumber,
      items: result.order.items.map((item) => ({
        productName: item.productName,
        variantName: item.variantName,
        qty: item.qty,
        lineTotal: item.lineTotal,
      })),
      total: result.order.total,
      buyerName: result.order.buyerName,
      fulfillment: result.order.fulfillment,
      address: result.order.address,
      note: result.order.note,
      orderCode: result.order.code,
      statusUrl,
    });

    return okResponse(
      {
        order: {
          code: result.order.code,
          seqNo: result.order.seqNo,
          status: result.order.status,
          subtotal: result.order.subtotal,
          total: result.order.total,
          expiresAt: result.order.expiresAt,
          items: result.order.items,
        },
        statusPath,
        statusUrl,
        waUrl,
        isIdempotentReplay: result.isIdempotentReplay,
      },
      result.isIdempotentReplay ? 200 : 201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
