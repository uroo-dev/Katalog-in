import { describe, expect, it, vi } from "vitest";
import { generateClientUuid } from "@/lib/client-utils";

describe("generateClientUuid (LAN HTTP non-secure context safety)", () => {
  it("generates a valid UUID v4 even when crypto.randomUUID is unavailable", () => {
    const originalCrypto = globalThis.crypto;
    vi.stubGlobal("crypto", {
      getRandomValues: originalCrypto.getRandomValues.bind(originalCrypto),
    });

    try {
      const id = generateClientUuid();
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
    } finally {
      vi.stubGlobal("crypto", originalCrypto);
    }
  });
});
