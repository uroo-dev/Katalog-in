import { NextResponse } from "next/server";
import { readUploadedFile } from "@/lib/uploads";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const buffer = await readUploadedFile(path);

  if (!buffer) {
    return NextResponse.json({ success: false, error: "File tidak ditemukan" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
