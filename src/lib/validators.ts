import { z } from "zod";

export const RESERVED_SLUGS = new Set([
  "admin",
  "administrator",
  "api",
  "app",
  "auth",
  "checkout",
  "dashboard",
  "demo",
  "health",
  "home",
  "login",
  "logout",
  "o",
  "onboarding",
  "order",
  "orders",
  "privacy",
  "privasi",
  "register",
  "root",
  "s",
  "settings",
  "signup",
  "static",
  "terms",
  "uploads",
  "user",
  "users",
  "www",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export const LINK_TYPES = [
  "wa",
  "instagram",
  "tiktok",
  "shopee",
  "tokopedia",
  "website",
  "custom",
] as const;

export type LinkType = (typeof LINK_TYPES)[number];

export const FULFILLMENT_TYPES = ["pickup", "delivery"] as const;
export type FulfillmentType = (typeof FULFILLMENT_TYPES)[number];

/**
 * Normalizes an Indonesian/international WhatsApp number to 62xxxxxxxxxx format.
 * Removes spaces, +, and -. Replaces leading 0 with 62. Validates ^62[0-9]{8,13}$.
 */
export function normalizeWaNumber(input: string): string {
  const stripped = input.replace(/[\s+-]/g, "");
  const normalized = stripped.startsWith("0")
    ? `62${stripped.slice(1)}`
    : stripped;

  if (!/^62[0-9]{8,13}$/.test(normalized)) {
    throw new Error("Nomor WhatsApp tidak valid. Gunakan format 08xx atau 628xx.");
  }

  return normalized;
}

export const waNumberSchema = z
  .string()
  .trim()
  .min(8, "Nomor WhatsApp wajib diisi")
  .transform((val, ctx) => {
    try {
      return normalizeWaNumber(val);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : "Nomor WhatsApp tidak valid",
      });
      return z.NEVER;
    }
  });

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug minimal 3 karakter")
  .max(30, "Slug maksimal 30 karakter")
  .regex(/^[a-z0-9-]+$/, "Slug hanya boleh berisi huruf kecil, angka, dan strip (-)")
  .refine((val) => !val.startsWith("-") && !val.endsWith("-"), {
    message: "Slug tidak boleh diawali atau diakhiri tanda strip (-)",
  })
  .refine((val) => !RESERVED_SLUGS.has(val), {
    message: "Slug ini dipesan sistem, silakan pilih slug lain",
  });

export function validateSafeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("URL tidak valid, sertakan https:// atau http://");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("URL hanya boleh memakai protokol http:// atau https://");
  }
  return parsed.toString();
}

export const safeLinkSchema = z
  .object({
    type: z.enum(LINK_TYPES),
    label: z.string().trim().min(1, "Label link wajib diisi").max(60, "Label maksimal 60 karakter"),
    url: z.string().trim().min(1, "URL wajib diisi").max(500, "URL terlalu panjang"),
    isVisible: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.type === "wa" && /^[\d\s+-]+$/.test(data.url)) {
      try {
        const wa = normalizeWaNumber(data.url);
        data.url = `https://wa.me/${wa}`;
        return;
      } catch (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["url"],
          message: err instanceof Error ? err.message : "Nomor WA tidak valid",
        });
        return;
      }
    }

    try {
      data.url = validateSafeHttpUrl(data.url);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["url"],
        message: err instanceof Error ? err.message : "URL tidak valid",
      });
    }
  });

export function slugifyProductName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return base.slice(0, 60) || "produk";
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const onboardingSchema = z.object({
  name: z.string().trim().min(2, "Nama toko minimal 2 karakter").max(80),
  slug: slugSchema,
  waNumber: waNumberSchema,
  bio: z.string().trim().max(160, "Bio maksimal 160 karakter").optional().default(""),
  logoPath: z.string().trim().max(500).nullable().optional(),
  openHours: z
    .object({
      summary: z.string().trim().max(100).optional().default(""),
    })
    .nullable()
    .optional(),
});

export function validateSafeMediaOrHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("/api/uploads/")) {
    return trimmed;
  }
  return validateSafeHttpUrl(trimmed);
}

export const bankAccountSchema = z.object({
  id: z.string().trim().min(1).max(60),
  bank: z.string().trim().min(1, "Nama bank atau e-wallet wajib diisi").max(40),
  accountNo: z.string().trim().min(3, "Nomor rekening wajib diisi").max(40),
  accountName: z.string().trim().max(80).optional().default(""),
});

export const paymentInfoSchema = z.object({
  accounts: z.array(bankAccountSchema).max(10).optional().default([]),
  qrisCode: z.string().trim().max(1500, "Kode QRIS maksimal 1500 karakter").nullable().optional(),
  qrisPath: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((val, ctx) => {
      if (!val) return null;
      try {
        return validateSafeMediaOrHttpUrl(val);
      } catch (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: err instanceof Error ? err.message : "URL gambar QRIS tidak valid",
        });
        return z.NEVER;
      }
    }),
  note: z.string().trim().max(300, "Catatan pembayaran maksimal 300 karakter").nullable().optional(),
});

export const templateTokensSchema = z.object({
  bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Gunakan format warna hex 6 digit (#ffffff)"),
  surfaceColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  mutedColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  borderColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  subtextColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentTextColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  cardRadius: z.enum(["none", "md", "xl", "2xl", "full"]),
  linkStyle: z.enum(["card", "pill", "outline"]),
  catalogLayout: z.enum(["grid-2", "list"]),
  heroAlign: z.enum(["center", "left"]),
});

export const themeConfigSchema = z.object({
  version: z.literal(1),
  presetId: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  tokens: templateTokensSchema,
  customCss: z.string().max(6000).nullable().optional(),
  htmlLayout: z.string().max(12000).nullable().optional(),
});

export const storeUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: slugSchema.optional(),
  waNumber: waNumberSchema.optional(),
  bio: z.string().trim().max(160).nullable().optional(),
  logoPath: z.string().trim().max(500).nullable().optional(),
  isOpen: z.boolean().optional(),
  minOrder: z.number().int().min(0, "Minimal order tidak boleh negatif").optional(),
  openHours: z
    .object({
      summary: z.string().trim().max(100).optional().default(""),
    })
    .nullable()
    .optional(),
  paymentInfo: paymentInfoSchema.nullable().optional(),
  themeConfig: themeConfigSchema.nullable().optional(),
});

export const variantInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Nama varian wajib diisi").max(80),
  sku: z.string().trim().max(60).nullable().optional(),
  price: z.number().int().min(0, "Harga tidak boleh negatif").nullable().optional(),
  stock: z.number().int().min(0, "Stok minimal 0").nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(1, "Nama produk wajib diisi").max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  basePrice: z.number().int().min(0, "Harga dasar tidak boleh negatif"),
  categoryId: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional().default(true),
  imagePaths: z
    .array(z.string().trim().min(1).max(500))
    .min(1, "Minimal 1 foto produk")
    .max(5, "Maksimal 5 foto produk"),
  variants: z
    .array(variantInputSchema)
    .min(1, "Minimal 1 varian atau stok utama")
    .max(50, "Maksimal 50 varian"),
});

export const cartValidateSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        qty: z.number().int().min(1).max(999),
        expectedUnitPrice: z.number().int().min(0).optional(),
      })
    )
    .min(1, "Keranjang kosong")
    .max(50),
});

export const checkoutSchema = z
  .object({
    idempotencyKey: z.string().trim().min(8).max(100),
    buyerName: z.string().trim().min(2, "Nama pembeli wajib diisi").max(80),
    buyerWa: waNumberSchema,
    fulfillment: z.enum(FULFILLMENT_TYPES),
    address: z.string().trim().max(400).nullable().optional(),
    note: z.string().trim().max(300, "Catatan maksimal 300 karakter").nullable().optional(),
    items: z
      .array(
        z.object({
          variantId: z.string().min(1),
          qty: z.number().int().min(1).max(999),
          expectedUnitPrice: z.number().int().min(0),
        })
      )
      .min(1, "Minimal 1 item dalam pesanan")
      .max(50),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillment === "delivery" && (!data.address || data.address.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["address"],
        message: "Alamat lengkap wajib diisi jika pesanan dikirim",
      });
    }
  });
