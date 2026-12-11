import { prisma } from "@/lib/prisma";
import { slugSchema } from "@/lib/validators";
import { getCurrentUserWithStore } from "@/lib/auth";
import { handleApiError, okResponse } from "@/lib/api-response";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawSlug = searchParams.get("slug") || "";
    const parsed = slugSchema.safeParse(rawSlug);
    if (!parsed.success) {
      return okResponse({
        available: false,
        reason: parsed.error.issues[0]?.message || "Slug tidak valid",
      });
    }

    const auth = await getCurrentUserWithStore();
    const ownStoreId = auth?.store?.id;

    const [store, redirectRow] = await Promise.all([
      prisma.store.findUnique({
        where: { slug: parsed.data },
        select: { id: true },
      }),
      prisma.storeSlugRedirect.findUnique({
        where: { oldSlug: parsed.data },
        select: { storeId: true },
      }),
    ]);

    const takenByOtherStore = store && store.id !== ownStoreId;
    const takenByOtherRedirect = redirectRow && redirectRow.storeId !== ownStoreId;

    if (takenByOtherStore || takenByOtherRedirect) {
      return okResponse({
        available: false,
        reason: "Slug ini sudah digunakan",
      });
    }

    return okResponse({
      available: true,
      slug: parsed.data,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
