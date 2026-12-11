import { describe, expect, it } from "vitest";
import {
  normalizeWaNumber,
  safeLinkSchema,
  slugSchema,
  validateSafeHttpUrl,
} from "@/lib/validators";

describe("normalizeWaNumber (F-A4)", () => {
  it("converts 08xx with spaces, +, and dashes to 628xx", () => {
    expect(normalizeWaNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWaNumber("+62 812-3456-7890")).toBe("6281234567890");
    expect(normalizeWaNumber("628123456789")).toBe("628123456789");
  });

  it("rejects invalid phone numbers", () => {
    expect(() => normalizeWaNumber("0812")).toThrow();
    expect(() => normalizeWaNumber("1234567890")).toThrow();
    expect(() => normalizeWaNumber("abc")).toThrow();
  });
});

describe("slugSchema (F-A3)", () => {
  it("accepts valid store slugs", () => {
    expect(slugSchema.parse("kopi-senja-01")).toBe("kopi-senja-01");
    expect(slugSchema.parse("ABC")).toBe("abc");
  });

  it("rejects reserved system slugs and invalid formats", () => {
    for (const reserved of ["admin", "login", "api", "dashboard", "o", "s", "uploads"]) {
      expect(() => slugSchema.parse(reserved)).toThrow();
    }
    expect(() => slugSchema.parse("ab")).toThrow();
    expect(() => slugSchema.parse("a".repeat(31))).toThrow();
    expect(() => slugSchema.parse("toko_saya")).toThrow();
    expect(() => slugSchema.parse("-toko")).toThrow();
  });
});

describe("URL security validation (NF-5)", () => {
  it("rejects javascript: and data: schemes", () => {
    expect(() => validateSafeHttpUrl("javascript:alert(1)")).toThrow();
    expect(() => validateSafeHttpUrl("data:text/html,<script>")).toThrow();
    expect(validateSafeHttpUrl("https://instagram.com/kopisenja")).toBe(
      "https://instagram.com/kopisenja"
    );
  });

  it("normalizes raw WA phone numbers when link type is wa", () => {
    const parsed = safeLinkSchema.parse({
      type: "wa",
      label: "Chat Admin",
      url: "0812-3456-7890",
    });
    expect(parsed.url).toBe("https://wa.me/6281234567890");
  });
});
