import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, saveCompressedWebpImage, UploadError } from "@/lib/uploads";

const testStoreId = `test-upload-${Date.now()}`;
const uploadDir = path.resolve(process.cwd(), "storage", "uploads", testStoreId);

describe("saveCompressedWebpImage (F-C2)", () => {
  afterAll(async () => {
    await fs.rm(uploadDir, { recursive: true, force: true });
  });

  it("compresses oversized PNG (>1200px wide) to WebP <= 1200px", async () => {
    const largePng = await sharp({
      create: {
        width: 2000,
        height: 1000,
        channels: 3,
        background: { r: 16, g: 185, b: 129 },
      },
    })
      .png()
      .toBuffer();

    const savedUrl = await saveCompressedWebpImage(largePng, testStoreId);
    expect(savedUrl).toMatch(new RegExp(`^/api/uploads/${testStoreId}/[a-f0-9-]+\\.webp$`));

    const filename = savedUrl.split("/").pop()!;
    const outMeta = await sharp(path.join(uploadDir, filename)).metadata();
    expect(outMeta.format).toBe("webp");
    expect(outMeta.width).toBe(1200);
  });

  it("rejects files larger than 2 MB", async () => {
    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 1, 0xff);
    await expect(saveCompressedWebpImage(oversized, testStoreId)).rejects.toThrow(
      UploadError
    );
  });
});
