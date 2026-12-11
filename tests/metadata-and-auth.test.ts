import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import { buildProductMetadata, buildStoreMetadata } from "@/lib/metadata";

describe("OpenGraph Metadata Preview (AC-5, NF-8)", () => {
  it("generates store OG title, description, and image from logo or fallback", () => {
    const meta = buildStoreMetadata({
      store: {
        name: "Kopi Senja",
        slug: "kopi-senja",
        bio: "Kopi susu aren segar setiap hari",
        logoPath: "/api/uploads/store1/logo.webp",
        metaTitle: null,
        metaDescription: null,
      },
      firstProductImagePath: null,
      baseUrl: "https://katalogin.id",
    });

    expect(meta.title).toBe("Kopi Senja");
    expect(meta.description).toBe("Kopi susu aren segar setiap hari");
    expect(meta.openGraph).toMatchObject({
      title: "Kopi Senja",
      description: "Kopi susu aren segar setiap hari",
      images: [{ url: "https://katalogin.id/api/uploads/store1/logo.webp" }],
    });

    const fallbackMeta = buildStoreMetadata({
      store: {
        name: "Toko Baru",
        slug: "toko-baru",
        bio: null,
        logoPath: null,
        metaTitle: null,
        metaDescription: null,
      },
      firstProductImagePath: null,
      baseUrl: "https://katalogin.id",
    });
    expect(fallbackMeta.openGraph?.images).toEqual([
      { url: "https://katalogin.id/api/og-fallback?title=Toko%20Baru" },
    ]);
  });

  it("generates product OG title, description, and image", () => {
    const meta = buildProductMetadata({
      storeName: "Kopi Senja",
      productName: "Es Kopi Susu",
      productDescription: null,
      basePrice: 25000,
      firstImagePath: "/api/uploads/store1/prod.webp",
      baseUrl: "https://katalogin.id",
    });

    expect(meta.title).toBe("Es Kopi Susu - Kopi Senja");
    expect(meta.description).toContain("Rp25.000");
    expect(meta.openGraph?.images).toEqual([
      { url: "https://katalogin.id/api/uploads/store1/prod.webp" },
    ]);
  });
});

describe("Auth Password & Session JWT (F-A1, NF-5)", () => {
  it("hashes password and signs/verifies session JWT", async () => {
    const hash = await hashPassword("rahasia123");
    expect(hash).not.toBe("rahasia123");
    expect(await verifyPassword("rahasia123", hash)).toBe(true);
    expect(await verifyPassword("salah", hash)).toBe(false);

    const token = await signSessionToken({
      userId: "user-1",
      email: "owner@toko.id",
      name: "Bima",
    });
    const payload = await verifySessionToken(token);
    expect(payload).toEqual({
      userId: "user-1",
      email: "owner@toko.id",
      name: "Bima",
    });
    expect(await verifySessionToken("invalid.token.here")).toBeNull();
  });
});
