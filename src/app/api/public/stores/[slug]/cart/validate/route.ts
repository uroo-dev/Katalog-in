import { prisma } from "@/lib/prisma";
import { validateCartForStore } from "@/lib/checkout";
import { cartValidateSchema } from "@/lib/validators";
import { handleApiError, okResponse } from "@/lib/api-response";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();
    const { items } = cartValidateSchema.parse(body);

    const validation = await validateCartForStore(prisma, slug.toLowerCase(), items);
    return okResponse(validation);
  } catch (error) {
    return handleApiError(error);
  }
}
