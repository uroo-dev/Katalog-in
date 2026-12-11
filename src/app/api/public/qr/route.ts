import { NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const data = searchParams.get("data")?.trim() || "";
  const format = searchParams.get("format") === "svg" ? "svg" : "png";
  const download = searchParams.get("download") === "1";
  const rawFilename = searchParams.get("filename") || "qr-katalogin";
  const safeFilename =
    rawFilename.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 60) || "qr-katalogin";

  if (!data || data.length > 1500) {
    return NextResponse.json(
      { success: false, error: "Data QR wajib diisi (maksimal 1500 karakter)" },
      { status: 400 }
    );
  }

  if (format === "svg") {
    const svg = await QRCode.toString(data, {
      type: "svg",
      width: 400,
      margin: 2,
      errorCorrectionLevel: "M",
    });
    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        ...(download
          ? { "Content-Disposition": `attachment; filename="${safeFilename}.svg"` }
          : {}),
      },
    });
  }

  const pngBuffer = await QRCode.toBuffer(data, {
    type: "png",
    width: 600,
    margin: 2,
    errorCorrectionLevel: "M",
  });

  return new NextResponse(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600",
      ...(download
        ? { "Content-Disposition": `attachment; filename="${safeFilename}.png"` }
        : {}),
    },
  });
}
