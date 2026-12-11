import { clearSessionCookie, isSameOriginRequest } from "@/lib/auth";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }
    await clearSessionCookie();
    return okResponse({ loggedOut: true });
  } catch (error) {
    return handleApiError(error);
  }
}
