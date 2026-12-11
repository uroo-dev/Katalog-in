import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import { MAX_UPLOAD_BYTES, saveCompressedWebpImage, UploadError } from "@/lib/uploads";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth) throw new ApiError(401, "Silakan login terlebih dahulu");
    if (!auth.store) throw new ApiError(404, "Toko belum dibuat");

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new UploadError(400, "File gambar tidak ditemukan");
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new UploadError(400, "Ukuran foto maksimal 2 MB");
    }

    const arrayBuffer = await file.arrayBuffer();
    const savedPath = await saveCompressedWebpImage(
      Buffer.from(arrayBuffer),
      auth.store.id
    );

    return okResponse({ path: savedPath }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
