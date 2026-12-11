import { prisma } from "@/lib/prisma";
import { handleApiError, okResponse } from "@/lib/api-response";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return okResponse({ status: "ok", db: "connected" });
  } catch (error) {
    return handleApiError(error);
  }
}
