import { describe, expect, it } from "vitest";
import {
  buildTemplateSegments,
  convertHtmlToKataloginTemplate,
  normalizeStoreTemplate,
  sanitizeAndScopeCss,
} from "@/lib/template";
import { DEFAULT_TEMPLATE, TEMPLATE_PRESETS } from "@/lib/template-presets";

describe("sanitizeAndScopeCss", () => {
  it("scopes body/html/:root and custom selectors under .katalogin-tpl-root", () => {
    const css = `
      body { background-color: #111827; color: #f9fafb; }
      .hero, .banner { padding: 16px; border-radius: 12px; }
    `;
    const scoped = sanitizeAndScopeCss(css);
    expect(scoped).toContain(".katalogin-tpl-root { background-color: #111827; color: #f9fafb; }");
    expect(scoped).toContain(
      ".katalogin-tpl-root .hero, .katalogin-tpl-root .banner { padding: 16px; border-radius: 12px; }"
    );
  });

  it("strips dangerous directives, external urls, expressions, and position property", () => {
    const css = `
      @import url("https://evil.test/steal.css");
      .box {
        background: url("https://evil.test/bg.png");
        width: expression(alert(1));
        position: fixed;
        padding: 20px;
      }
    `;
    const scoped = sanitizeAndScopeCss(css);
    expect(scoped).not.toContain("@import");
    expect(scoped).not.toContain("evil.test");
    expect(scoped).not.toContain("expression");
    expect(scoped).not.toContain("position");
    expect(scoped).toContain(".katalogin-tpl-root .box { padding: 20px; }");
  });
});

describe("convertHtmlToKataloginTemplate", () => {
  it("extracts color tokens, strips XSS payloads, and preserves interactive slots", () => {
    const rawHtml = `
      <style>
        body { background-color: #0f172a; color: #f8fafc; }
        .hero-banner { background: #1e293b; border-radius: 20px; text-align: left; }
        .cta { background: #10b981; }
      </style>
      <script>window.__hacked = true;</script>
      <div class="hero-banner" onclick="alert(1)">
        <a href="javascript:alert(2)">Bad Link</a>
        <h1>{{store.name}}</h1>
      </div>
      <!-- LINKS -->
    `;

    const { template, notes } = convertHtmlToKataloginTemplate(rawHtml);

    expect(template.version).toBe(1);
    expect(template.presetId).toBe("custom");
    expect(template.tokens.bgColor).toBe("#0f172a");
    expect(template.tokens.surfaceColor).toBe("#1e293b");
    expect(template.tokens.accentColor).toBe("#10b981");
    expect(template.tokens.cardRadius).toBe("2xl");
    expect(template.tokens.heroAlign).toBe("left");
    expect(template.customCss).toContain(".katalogin-tpl-root");
    expect(template.htmlLayout).not.toContain("<script");
    expect(template.htmlLayout).not.toContain("onclick");
    expect(template.htmlLayout).not.toContain("javascript:");
    expect(template.htmlLayout).toContain("{{links}}");
    expect(template.htmlLayout).toContain("{{catalog}}");
    expect(template.htmlLayout).toContain("{{payment}}");
    expect(notes.length).toBeGreaterThan(0);
  });
});

describe("buildTemplateSegments", () => {
  it("escapes store fields against HTML injection and splits slots cleanly", () => {
    const segments = buildTemplateSegments(
      `<header><h1>{{store.name}}</h1><p>{{store.bio}}</p><span>{{store.status}}</span></header>{{links}}{{catalog}}`,
      {
        name: 'Toko <script>alert("x")</script>',
        slug: "toko-aman",
        bio: 'Promo & "Diskon" > 50%',
        logoPath: null,
        isOpen: false,
        openHoursSummary: "09.00 - 17.00",
      }
    );

    const htmlSegment = segments.find((s) => s.type === "html");
    expect(htmlSegment?.type).toBe("html");
    if (htmlSegment?.type === "html") {
      expect(htmlSegment.content).not.toContain("<script>");
      expect(htmlSegment.content).toContain("Sedang tutup");
      expect(htmlSegment.content).toContain("&amp;");
    }

    expect(segments.some((s) => s.type === "links")).toBe(true);
    expect(segments.some((s) => s.type === "catalog")).toBe(true);
    expect(segments.some((s) => s.type === "payment")).toBe(true);
  });
});

describe("normalizeStoreTemplate", () => {
  it("defaults safely on invalid input and restores matched presets", () => {
    expect(normalizeStoreTemplate(null)).toEqual(DEFAULT_TEMPLATE);
    expect(normalizeStoreTemplate("invalid")).toEqual(DEFAULT_TEMPLATE);

    const midnight = TEMPLATE_PRESETS.find((p) => p.presetId === "midnight-studio")!;
    const normalized = normalizeStoreTemplate({
      presetId: "midnight-studio",
      name: midnight.name,
      tokens: midnight.tokens,
      customCss: "<script>body { position: fixed; color: #fff; }",
      htmlLayout: "<div>{{store.name}}<script>bad()</script></div>",
    });

    expect(normalized.presetId).toBe("midnight-studio");
    expect(normalized.customCss).toContain(".katalogin-tpl-root");
    expect(normalized.customCss).not.toContain("position");
    expect(normalized.htmlLayout).not.toContain("<script");
  });
});
