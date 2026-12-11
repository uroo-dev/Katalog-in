import { getCurrentUserWithStore } from "@/lib/auth";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await getCurrentUserWithStore();
    if (!auth) {
      throw new ApiError(401, "Silakan login terlebih dahulu");
    }
    return okResponse(auth);
  } catch (error) {
    return handleApiError(error);
  }
}
