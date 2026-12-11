import type { CSSProperties } from "react";

export type CardRadius = "none" | "md" | "xl" | "2xl" | "full";
export type LinkStyle = "card" | "pill" | "outline";
export type CatalogLayout = "grid-2" | "list";
export type HeroAlign = "center" | "left";

export interface StoreTemplateTokens {
  bgColor: string;
  surfaceColor: string;
  mutedColor: string;
  borderColor: string;
  textColor: string;
  subtextColor: string;
  accentColor: string;
  accentTextColor: string;
  cardRadius: CardRadius;
  linkStyle: LinkStyle;
  catalogLayout: CatalogLayout;
  heroAlign: HeroAlign;
}

export interface StoreTemplateConfig {
  version: 1;
  presetId: string;
  name: string;
  tokens: StoreTemplateTokens;
  customCss: string | null;
  htmlLayout: string | null;
}

export type TemplateSegment =
  | { type: "html"; content: string }
  | { type: "links" }
  | { type: "catalog" }
  | { type: "payment" };

export const TEMPLATE_PRESETS: StoreTemplateConfig[] = [
  {
    version: 1,
    presetId: "clean-emerald",
    name: "Minimalis Segar",
    tokens: {
      bgColor: "#faf9f7",
      surfaceColor: "#ffffff",
      mutedColor: "#f2f0ec",
      borderColor: "#e5e2dc",
      textColor: "#18181b",
      subtextColor: "#52525b",
      accentColor: "#059669",
      accentTextColor: "#ffffff",
      cardRadius: "2xl",
      linkStyle: "card",
      catalogLayout: "grid-2",
      heroAlign: "center",
    },
    customCss: null,
    htmlLayout: null,
  },
  {
    version: 1,
    presetId: "warm-cafe",
    name: "Kedai & Kuliner",
    tokens: {
      bgColor: "#faf4ec",
      surfaceColor: "#ffffff",
      mutedColor: "#f3e8d8",
      borderColor: "#e6d5be",
      textColor: "#291d14",
      subtextColor: "#6e5644",
      accentColor: "#c2410c",
      accentTextColor: "#ffffff",
      cardRadius: "xl",
      linkStyle: "card",
      catalogLayout: "list",
      heroAlign: "left",
    },
    customCss: null,
    htmlLayout: null,
  },
  {
    version: 1,
    presetId: "midnight-studio",
    name: "Gelap Modern",
    tokens: {
      bgColor: "#0b0c10",
      surfaceColor: "#15171e",
      mutedColor: "#1e212b",
      borderColor: "#2b2f3c",
      textColor: "#f4f4f5",
      subtextColor: "#a1a1aa",
      accentColor: "#38bdf8",
      accentTextColor: "#082f49",
      cardRadius: "xl",
      linkStyle: "pill",
      catalogLayout: "grid-2",
      heroAlign: "center",
    },
    customCss: null,
    htmlLayout: null,
  },
  {
    version: 1,
    presetId: "soft-boutique",
    name: "Butik & Hampers",
    tokens: {
      bgColor: "#fdf4f5",
      surfaceColor: "#ffffff",
      mutedColor: "#fae8ea",
      borderColor: "#f3cdd3",
      textColor: "#2d161b",
      subtextColor: "#754c54",
      accentColor: "#be123c",
      accentTextColor: "#ffffff",
      cardRadius: "2xl",
      linkStyle: "outline",
      catalogLayout: "grid-2",
      heroAlign: "center",
    },
    customCss: null,
    htmlLayout: null,
  },
];

export const DEFAULT_TEMPLATE = TEMPLATE_PRESETS[0];

export const SAMPLE_HTML_FOR_CONVERTER = `<style>
  body {
    background-color: #0f172a;
    color: #f8fafc;
    font-family: sans-serif;
  }
  .hero-banner {
    background: #1e293b;
    border: 1px solid #334155;
    border-radius: 20px;
    padding: 24px;
    text-align: center;
  }
  .badge-status {
    display: inline-block;
    background: #10b981;
    color: #052e16;
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 12px;
    font-weight: bold;
  }
</style>
<div class="hero-banner">
  {{store.logo}}
  <h1>{{store.name}}</h1>
  <p>{{store.bio}}</p>
  <span class="badge-status">{{store.status}}</span>
</div>
{{links}}
{{catalog}}
{{payment}}`;

export function getTemplateCssVars(tokens: StoreTemplateTokens): CSSProperties {
  return {
    "--surface": tokens.bgColor,
    "--surface-elevated": tokens.surfaceColor,
    "--surface-muted": tokens.mutedColor,
    "--border-subtle": tokens.borderColor,
    "--text-primary": tokens.textColor,
    "--text-muted": tokens.subtextColor,
    "--accent": tokens.accentColor,
    "--accent-hover": tokens.accentColor,
    "--accent-soft": `${tokens.accentColor}20`,
    "--accent-ink": tokens.accentTextColor,
  } as CSSProperties;
}

export function getRadiusClass(radius: CardRadius): string {
  switch (radius) {
    case "none":
      return "rounded-none";
    case "md":
      return "rounded-lg";
    case "xl":
      return "rounded-xl";
    case "full":
      return "rounded-3xl";
    default:
      return "rounded-2xl";
  }
}
