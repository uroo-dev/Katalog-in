import { describe, expect, it } from "vitest";
import { isLikelyEmvQris, normalizePaymentInfo } from "@/lib/payment";
import { paymentInfoSchema } from "@/lib/validators";
import { GET as qrGet } from "@/app/api/public/qr/route";

describe("normalizePaymentInfo", () => {
  it("supports legacy single-account JSON structure", () => {
    const normalized = normalizePaymentInfo({
      bank: "BCA",
      account_no: "5420987612",
      account_name: "Bima Pratama",
      qris_path: "/api/uploads/s1/qris.webp",
    });

    expect(normalized).toEqual({
      accounts: [
        {
          id: "acc-0",
          bank: "BCA",
          accountNo: "5420987612",
          accountName: "Bima Pratama",
        },
      ],
      qrisCode: null,
      qrisPath: "/api/uploads/s1/qris.webp",
      note: null,
    });
  });

  it("supports multi-account + qrisCode + note structure", () => {
    const normalized = normalizePaymentInfo({
      accounts: [
        { id: "1", bank: "BCA", accountNo: "111222333", accountName: "Toko A" },
        { id: "2", bank: "DANA", accountNo: "081234567890", accountName: "Toko A" },
      ],
      qrisCode: "00020101021126570011ID.CO.BRI.WWW01189360000201234567896304ABCD",
      qrisPath: null,
      note: "Kirim bukti ke WA",
    });

    expect(normalized.accounts).toHaveLength(2);
    expect(normalized.qrisCode).toContain("00020101");
    expect(normalized.note).toBe("Kirim bukti ke WA");
    expect(isLikelyEmvQris(normalized.qrisCode!)).toBe(true);
  });
});

describe("paymentInfoSchema", () => {
  it("rejects unsafe javascript: qrisPath URLs", () => {
    expect(() =>
      paymentInfoSchema.parse({
        accounts: [],
        qrisPath: "javascript:alert(1)",
      })
    ).toThrow();
  });
});

describe("GET /api/public/qr", () => {
  it("generates PNG and SVG QR codes and rejects empty data", async () => {
    const badRes = await qrGet(new Request("http://localhost:3000/api/public/qr?data="));
    expect(badRes.status).toBe(400);

    const pngRes = await qrGet(
      new Request("http://localhost:3000/api/public/qr?data=https%3A%2F%2Fkatalogin.id%2Fs%2Fkopi-senja&download=1")
    );
    expect(pngRes.status).toBe(200);
    expect(pngRes.headers.get("content-type")).toBe("image/png");
    expect(pngRes.headers.get("content-disposition")).toContain("attachment;");

    const svgRes = await qrGet(
      new Request("http://localhost:3000/api/public/qr?data=000201010211&format=svg")
    );
    expect(svgRes.status).toBe(200);
    expect(svgRes.headers.get("content-type")).toContain("image/svg+xml");
    const svgText = await svgRes.text();
    expect(svgText).toContain("<svg");
  });
});
