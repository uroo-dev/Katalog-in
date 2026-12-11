import { describe, expect, it } from "vitest";
import { formatRupiah } from "@/lib/format";
import { buildCheckoutWhatsAppUrl, getStockBadge } from "@/lib/whatsapp";

describe("formatRupiah (NF-3)", () => {
  it("formats integer rupiah without space after Rp", () => {
    expect(formatRupiah(25000)).toBe("Rp25.000");
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(1250000)).toBe("Rp1.250.000");
  });
});

describe("getStockBadge (F-C5)", () => {
  it("maps null, 0, <=5, and >5 stock correctly", () => {
    expect(getStockBadge(null)).toEqual({ status: "available", label: "Tersedia" });
    expect(getStockBadge(0)).toEqual({ status: "out", label: "Habis" });
    expect(getStockBadge(5)).toEqual({ status: "low", label: "Sisa 5" });
    expect(getStockBadge(6)).toEqual({ status: "available", label: "Tersedia" });
  });
});

describe("buildCheckoutWhatsAppUrl (AC-4)", () => {
  it("uses 62 seller number and preserves newlines and emojis after URL decoding", () => {
    const url = buildCheckoutWhatsAppUrl({
      storeName: "Kopi Senja ☕",
      storeWaNumber: "6281234567890",
      items: [
        {
          productName: "Es Kopi Susu",
          variantName: "1 Liter",
          qty: 2,
          lineTotal: 156000,
        },
        {
          productName: "Brownies",
          variantName: "Standar",
          qty: 1,
          lineTotal: 45000,
        },
      ],
      total: 201000,
      buyerName: "Siti Rahma",
      fulfillment: "delivery",
      address: "Jl. Kemang Raya No. 12",
      note: "Tolong pisahkan es 🙏",
      orderCode: "KTL9X4M2QP",
      statusUrl: "https://katalogin.test/o/KTL9X4M2QP",
    });

    expect(url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    const encoded = url.split("?text=")[1];
    expect(encoded).toContain("%0A");
    const decoded = decodeURIComponent(encoded);
    expect(decoded).toContain("Halo Kopi Senja ☕, saya mau pesan:");
    expect(decoded).toContain("1. Es Kopi Susu (1 Liter) x2 = Rp156.000");
    expect(decoded).toContain("2. Brownies x1 = Rp45.000");
    expect(decoded).toContain("Total: Rp201.000");
    expect(decoded).toContain("Dikirim ke: Jl. Kemang Raya No. 12");
    expect(decoded).toContain("Tolong pisahkan es 🙏");
    expect(decoded).toContain("Kode order: KTL9X4M2QP");
    expect(decoded).toContain("Status: https://katalogin.test/o/KTL9X4M2QP");
  });
});
