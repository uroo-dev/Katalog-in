import sanitizeHtml from "sanitize-html";
import {
  DEFAULT_TEMPLATE,
  TEMPLATE_PRESETS,
  type CardRadius,
  type CatalogLayout,
  type HeroAlign,
  type LinkStyle,
  type StoreTemplateConfig,
  type TemplateSegment,
} from "@/lib/template-presets";

export * from "@/lib/template-presets";

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function pickHexColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (HEX_COLOR_RE.test(trimmed)) return trimmed.toLowerCase();
  const shortMatch = trimmed.match(/^#([0-9a-fA-F]{3})$/);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function getContrastingTextColor(bgHex: string): string {
  const normalized = pickHexColor(bgHex, "#059669");
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#18181b" : "#ffffff";
}

export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitizes custom HTML snippets strictly against XSS while preserving safe layout markup
 * and placeholder markers {{links}}, {{catalog}}, {{payment}}.
 */
export function sanitizeStorefrontHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      "div",
      "section",
      "header",
      "footer",
      "article",
      "h1",
      "h2",
      "h3",
      "h4",
      "p",
      "span",
      "strong",
      "em",
      "b",
      "i",
      "br",
      "hr",
      "ul",
      "ol",
      "li",
      "a",
      "img",
    ],
    allowedAttributes: {
      "*": ["class", "style"],
      a: ["href", "target", "rel", "class", "style"],
      img: ["src", "alt", "class", "style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/],
        "background-color": [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/],
        background: [/^#[0-9a-fA-F]{3,8}$/],
        "text-align": [/^(left|center|right)$/],
        padding: [/^[0-9.\s]+(px|rem|em|%)$/],
        margin: [/^[0-9.\s-]+(px|rem|em|%|auto)$/],
        "border-radius": [/^[0-9.\s]+(px|rem|em|%)$/],
        "font-size": [/^[0-9.]+(px|rem|em)$/],
        "font-weight": [/^(normal|bold|[1-9]00)$/],
        display: [/^(block|inline-block|flex|grid|none)$/],
        gap: [/^[0-9.\s]+(px|rem|em)$/],
        "max-width": [/^[0-9.]+(px|rem|em|%)$/],
      },
    },
    transformTags: {
      a: (_tagName, attribs) => ({
        tagName: "a",
        attribs: {
          ...attribs,
          target: "_blank",
          rel: "noopener noreferrer",
        },
      }),
      img: (_tagName, attribs) => {
        const src = attribs.src || "";
        const safeSrc =
          src.startsWith("/api/uploads/") ||
          src.startsWith("https://") ||
          src.startsWith("http://")
            ? src
            : "";
        const nextAttribs: Record<string, string> = safeSrc
          ? { ...attribs, src: safeSrc }
          : { alt: attribs.alt || "" };
        return {
          tagName: "img",
          attribs: nextAttribs,
        };
      },
    },
  });
}

/**
 * Strips unsafe CSS directives/URLs and scopes every selector under .katalogin-tpl-root.
 */
export function sanitizeAndScopeCss(rawCss: string): string {
  const stripped = rawCss
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/[<>]/g, "")
    .replace(/@import[^;]*;/gi, "")
    .replace(/@charset[^;]*;/gi, "");

  const scopedRules: string[] = [];
  const blockRe = /([^{}]+)\{([^{}]+)\}/g;
  let match: RegExpExecArray | null;

  while ((match = blockRe.exec(stripped)) !== null) {
    const rawSelectors = match[1].trim();
    const rawBody = match[2].trim();
    if (!rawSelectors || !rawBody || rawSelectors.startsWith("@")) continue;

    const cleanBody = rawBody
      .split(";")
      .map((decl) => decl.trim())
      .filter((decl) => {
        const colonIdx = decl.indexOf(":");
        if (colonIdx <= 0) return false;
        const prop = decl.slice(0, colonIdx).trim().toLowerCase();
        const val = decl.slice(colonIdx + 1).trim();
        if (!val || !/^[a-z-]+$/.test(prop)) return false;
        if (prop === "position" || prop === "behavior") return false;
        if (/(?:url|expression)\s*\(|(?:javascript|vbscript)\s*:/i.test(val)) {
          return false;
        }
        return true;
      })
      .join("; ");

    if (!cleanBody) continue;

    const prefixedSelectors = rawSelectors
      .split(",")
      .map((sel) => sel.trim())
      .filter(Boolean)
      .map((sel) => {
        if (/^(html|body|:root)$/i.test(sel)) {
          return ".katalogin-tpl-root";
        }
        return `.katalogin-tpl-root ${sel.replace(/^(html|body|:root)\s+/i, "")}`;
      })
      .join(", ");

    if (prefixedSelectors) {
      scopedRules.push(`${prefixedSelectors} { ${cleanBody}; }`);
    }
  }

  return scopedRules.join("\n").slice(0, 6000);
}

export function normalizeStoreTemplate(raw: unknown): StoreTemplateConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_TEMPLATE;
  }

  const obj = raw as Record<string, unknown>;
  const presetId = typeof obj.presetId === "string" ? obj.presetId : "clean-emerald";
  const matchedPreset =
    TEMPLATE_PRESETS.find((p) => p.presetId === presetId) ?? DEFAULT_TEMPLATE;

  const rawTokens =
    obj.tokens && typeof obj.tokens === "object" && !Array.isArray(obj.tokens)
      ? (obj.tokens as Record<string, unknown>)
      : {};

  const cardRadiusValues: CardRadius[] = ["none", "md", "xl", "2xl", "full"];
  const linkStyleValues: LinkStyle[] = ["card", "pill", "outline"];
  const catalogLayoutValues: CatalogLayout[] = ["grid-2", "list"];
  const heroAlignValues: HeroAlign[] = ["center", "left"];

  const accentColor = pickHexColor(
    rawTokens.accentColor,
    matchedPreset.tokens.accentColor
  );

  return {
    version: 1,
    presetId,
    name:
      typeof obj.name === "string" && obj.name.trim()
        ? obj.name.trim().slice(0, 60)
        : matchedPreset.name,
    tokens: {
      bgColor: pickHexColor(rawTokens.bgColor, matchedPreset.tokens.bgColor),
      surfaceColor: pickHexColor(
        rawTokens.surfaceColor,
        matchedPreset.tokens.surfaceColor
      ),
      mutedColor: pickHexColor(rawTokens.mutedColor, matchedPreset.tokens.mutedColor),
      borderColor: pickHexColor(rawTokens.borderColor, matchedPreset.tokens.borderColor),
      textColor: pickHexColor(rawTokens.textColor, matchedPreset.tokens.textColor),
      subtextColor: pickHexColor(rawTokens.subtextColor, matchedPreset.tokens.subtextColor),
      accentColor,
      accentTextColor: pickHexColor(
        rawTokens.accentTextColor,
        getContrastingTextColor(accentColor)
      ),
      cardRadius: cardRadiusValues.includes(rawTokens.cardRadius as CardRadius)
        ? (rawTokens.cardRadius as CardRadius)
        : matchedPreset.tokens.cardRadius,
      linkStyle: linkStyleValues.includes(rawTokens.linkStyle as LinkStyle)
        ? (rawTokens.linkStyle as LinkStyle)
        : matchedPreset.tokens.linkStyle,
      catalogLayout: catalogLayoutValues.includes(rawTokens.catalogLayout as CatalogLayout)
        ? (rawTokens.catalogLayout as CatalogLayout)
        : matchedPreset.tokens.catalogLayout,
      heroAlign: heroAlignValues.includes(rawTokens.heroAlign as HeroAlign)
        ? (rawTokens.heroAlign as HeroAlign)
        : matchedPreset.tokens.heroAlign,
    },
    customCss:
      typeof obj.customCss === "string" && obj.customCss.trim()
        ? sanitizeAndScopeCss(obj.customCss)
        : null,
    htmlLayout:
      typeof obj.htmlLayout === "string" && obj.htmlLayout.trim()
        ? sanitizeStorefrontHtml(obj.htmlLayout.slice(0, 12000))
        : null,
  };
}

/**
 * Converts a raw HTML + CSS snippet into a safe Katalogin Template Config JSON.
 */
export function convertHtmlToKataloginTemplate(rawHtml: string): {
  template: StoreTemplateConfig;
  notes: string[];
} {
  const notes: string[] = [];
  const styleBlocks: string[] = [];

  const htmlWithoutScripts = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_full, cssContent: string) => {
      styleBlocks.push(cssContent);
      return "";
    });

  const combinedCss = styleBlocks.join("\n");

  const bodyMatch = htmlWithoutScripts.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const rawBody = (bodyMatch ? bodyMatch[1] : htmlWithoutScripts)
    .replace(/<\/?(html|head|meta|title|link)[^>]*>/gi, "")
    .replace(/<!--\s*LINKS\s*-->/gi, "{{links}}")
    .replace(/<!--\s*CATALOG\s*-->/gi, "{{catalog}}")
    .replace(/<!--\s*PAYMENT\s*-->/gi, "{{payment}}")
    .trim();

  const base = { ...DEFAULT_TEMPLATE.tokens };

  const bodyBgMatch =
    combinedCss.match(/body\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})/i) ||
    combinedCss.match(/background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})/i);
  if (bodyBgMatch) {
    base.bgColor = pickHexColor(bodyBgMatch[1], base.bgColor);
    notes.push(`Warna latar terdeteksi: ${base.bgColor}`);
  }

  const bodyColorMatch = combinedCss.match(
    /body\s*\{[^}]*(?:^|[;\s])color\s*:\s*(#[0-9a-fA-F]{3,6})/i
  );
  if (bodyColorMatch) {
    base.textColor = pickHexColor(bodyColorMatch[1], base.textColor);
    notes.push(`Warna teks terdeteksi: ${base.textColor}`);
  }

  const cardBgMatch = combinedCss.match(
    /(?:\.card|\.hero|\.hero-banner|\.banner|\.container|\.box)\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})/i
  );
  if (cardBgMatch) {
    base.surfaceColor = pickHexColor(cardBgMatch[1], base.surfaceColor);
  } else if (getContrastingTextColor(base.bgColor) === "#ffffff") {
    base.surfaceColor = "#18181b";
    base.mutedColor = "#27272a";
    base.borderColor = "#3f3f46";
    base.subtextColor = "#a1a1aa";
  }

  if (getContrastingTextColor(base.bgColor) === "#ffffff" && !bodyColorMatch) {
    base.textColor = "#f4f4f5";
    base.subtextColor = "#a1a1aa";
    base.mutedColor = "#27272a";
    base.borderColor = "#334155";
  } else if (getContrastingTextColor(base.bgColor) === "#ffffff") {
    base.mutedColor = "#27272a";
    base.borderColor = "#334155";
    base.subtextColor = "#a1a1aa";
  }

  const accentMatch = combinedCss.match(
    /(?:\.btn|button|\.badge-status|\.badge|\.accent|\.cta)\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})/i
  );
  if (accentMatch) {
    base.accentColor = pickHexColor(accentMatch[1], base.accentColor);
    base.accentTextColor = getContrastingTextColor(base.accentColor);
    notes.push(`Warna aksen terdeteksi: ${base.accentColor}`);
  }

  const radiusMatch = combinedCss.match(/border-radius\s*:\s*(\d+)px/i);
  if (radiusMatch) {
    const px = Number.parseInt(radiusMatch[1], 10);
    if (px === 0) base.cardRadius = "none";
    else if (px <= 10) base.cardRadius = "md";
    else if (px <= 18) base.cardRadius = "xl";
    else base.cardRadius = "2xl";
  }

  if (/text-align\s*:\s*left/i.test(combinedCss)) {
    base.heroAlign = "left";
  }

  let sanitizedHtml = sanitizeStorefrontHtml(rawBody);
  if (sanitizedHtml) {
    if (!sanitizedHtml.includes("{{links}}")) {
      sanitizedHtml += "\n{{links}}";
      notes.push("Slot {{links}} ditambahkan agar tautan bio tetap tampil");
    }
    if (!sanitizedHtml.includes("{{catalog}}")) {
      sanitizedHtml += "\n{{catalog}}";
      notes.push("Slot {{catalog}} ditambahkan agar katalog & keranjang WA tetap aktif");
    }
    if (!sanitizedHtml.includes("{{payment}}")) {
      sanitizedHtml += "\n{{payment}}";
    }
  } else {
    notes.push("HTML kosong atau hanya berisi CSS; memakai token warna hasil konversi");
  }

  const scopedCss = combinedCss ? sanitizeAndScopeCss(combinedCss) : null;
  if (scopedCss) {
    notes.push("Blok <style> dibersihkan dari aturan berbahaya dan di-scope aman");
  }

  return {
    template: {
      version: 1,
      presetId: "custom",
      name: "Template Konversi HTML",
      tokens: base,
      customCss: scopedCss || null,
      htmlLayout: sanitizedHtml || null,
    },
    notes,
  };
}

/**
 * Interpolates safe store scalar placeholders into sanitized HTML and splits into
 * interactive React mount segments ({{links}}, {{catalog}}, {{payment}}).
 */
export function buildTemplateSegments(
  htmlLayout: string,
  storeData: {
    name: string;
    slug: string;
    bio: string | null;
    logoPath: string | null;
    isOpen: boolean;
    openHoursSummary: string | null;
  }
): TemplateSegment[] {
  const safeName = escapeHtmlText(storeData.name);
  const safeBio = escapeHtmlText(storeData.bio || "");
  const safeStatus = storeData.isOpen ? "Buka" : "Sedang tutup";
  const safeHours = escapeHtmlText(storeData.openHoursSummary || "");
  const safeSlug = escapeHtmlText(storeData.slug);
  const logoMarkup = storeData.logoPath
    ? `<img src="${escapeHtmlText(storeData.logoPath)}" alt="${safeName}" style="width:72px;height:72px;border-radius:16px;margin:0 auto 10px auto;display:block;" />`
    : `<span style="display:inline-block;padding:10px 14px;border-radius:12px;font-weight:bold;">${safeName.slice(0, 2).toUpperCase()}</span>`;

  const interpolated = htmlLayout
    .replace(/\{\{\s*store\.name\s*\}\}/gi, safeName)
    .replace(/\{\{\s*store\.bio\s*\}\}/gi, safeBio)
    .replace(/\{\{\s*store\.status\s*\}\}/gi, safeStatus)
    .replace(/\{\{\s*store\.openHours\s*\}\}/gi, safeHours)
    .replace(/\{\{\s*store\.slug\s*\}\}/gi, safeSlug)
    .replace(/\{\{\s*store\.logo\s*\}\}/gi, logoMarkup);

  const sanitized = sanitizeStorefrontHtml(interpolated);
  const parts = sanitized.split(/(\{\{(?:links|catalog|payment)\}\})/gi);

  const segments: TemplateSegment[] = [];
  let hasLinks = false;
  let hasCatalog = false;
  let hasPayment = false;

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === "{{links}}") {
      hasLinks = true;
      segments.push({ type: "links" });
    } else if (lower === "{{catalog}}") {
      hasCatalog = true;
      segments.push({ type: "catalog" });
    } else if (lower === "{{payment}}") {
      hasPayment = true;
      segments.push({ type: "payment" });
    } else if (part.trim()) {
      segments.push({ type: "html", content: part });
    }
  }

  if (!hasLinks) segments.push({ type: "links" });
  if (!hasCatalog) segments.push({ type: "catalog" });
  if (!hasPayment) segments.push({ type: "payment" });

  return segments;
}
