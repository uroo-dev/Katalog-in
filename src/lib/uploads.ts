import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB per PRD F-C2
export const MAX_IMAGE_WIDTH = 1200; // 1200 px per PRD F-C2

const UPLOADS_ROOT = path.resolve(process.cwd(), "storage", "uploads");

export class UploadError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "UploadError";
  }
}

/**
 * Validates an uploaded image buffer, resizes to max width 1200px, converts to WebP,
 * and saves under ./storage/uploads/{storeId}/{uuid}.webp (PRD F-C2).
 */
export async function saveCompressedWebpImage(
  buffer: Buffer,
  storeId: string
): Promise<string> {
  if (!/^[a-zA-Z0-9_-]+$/.test(storeId)) {
    throw new UploadError(400, "Store ID tidak valid");
  }

  if (buffer.byteLength === 0) {
    throw new UploadError(400, "File gambar kosong");
  }

  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new UploadError(400, "Ukuran foto maksimal 2 MB");
  }

  let webpBuffer: Buffer;
  try {
    const image = sharp(buffer, { failOn: "error" });
    const metadata = await image.metadata();
    const allowedFormats = new Set(["jpeg", "png", "webp", "gif"]);
    if (!metadata.format || !allowedFormats.has(metadata.format)) {
      throw new UploadError(400, "Format gambar harus JPG, PNG, WebP, atau GIF");
    }

    webpBuffer = await image
      .rotate()
      .resize({
        width: MAX_IMAGE_WIDTH,
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (err) {
    if (err instanceof UploadError) throw err;
    throw new UploadError(400, "Gagal memproses file gambar, pastikan file valid");
  }

  const targetDir = path.join(UPLOADS_ROOT, storeId);
  await fs.mkdir(targetDir, { recursive: true });

  const filename = `${crypto.randomUUID()}.webp`;
  const targetPath = path.join(targetDir, filename);
  await fs.writeFile(targetPath, webpBuffer);

  return `/api/uploads/${storeId}/${filename}`;
}

/**
 * Safely resolves an uploaded asset path under storage/uploads without path traversal.
 */
export async function readUploadedFile(segments: string[]): Promise<Buffer | null> {
  if (segments.length !== 2) return null;
  const [storeId, filename] = segments;

  if (!/^[a-zA-Z0-9_-]+$/.test(storeId)) return null;
  if (!/^[a-f0-9-]+\.webp$/i.test(filename)) return null;

  const fullPath = path.resolve(UPLOADS_ROOT, storeId, filename);
  if (!fullPath.startsWith(UPLOADS_ROOT + path.sep)) {
    return null;
  }

  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}
