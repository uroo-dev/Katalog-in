import { NextResponse } from "next/server";
import sharp from "sharp";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Katalogin").slice(0, 40);
  const escaped = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#059669"/>
    <rect x="64" y="64" width="1072" height="502" rx="32" fill="#064e3b"/>
    <text x="120" y="290" fill="#ecfdf5" font-size="64" font-family="sans-serif" font-weight="bold">${escaped}</text>
    <text x="120" y="365" fill="#a7f3d0" font-size="32" font-family="sans-serif">Pesan langsung via WhatsApp - Katalogin</text>
  </svg>`;

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

  return new NextResponse(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
