import { z } from "zod";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";
import { getCurrentUserWithStore, isSameOriginRequest } from "@/lib/auth";
import {
  buildTemplateSegments,
  convertHtmlToKataloginTemplate,
  normalizeStoreTemplate,
} from "@/lib/template";
import { themeConfigSchema } from "@/lib/validators";

const convertRequestSchema = z.object({
  html: z.string().max(40000, "Kode HTML maksimal 40.000 karakter").optional(),
  template: z.unknown().optional(),
});

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const auth = await getCurrentUserWithStore();
    if (!auth?.store) {
      throw new ApiError(401, "Silakan login terlebih dahulu");
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, "Format request tidak valid");
    }

    const parsed = convertRequestSchema.parse(body);
    const store = auth.store;
    const openHoursSummary =
      store.openHours &&
      typeof store.openHours === "object" &&
      "summary" in store.openHours &&
      typeof (store.openHours as { summary?: unknown }).summary === "string"
        ? ((store.openHours as { summary: string }).summary || null)
        : null;

    const buildPreviewSegments = (htmlLayout: string | null) =>
      htmlLayout
        ? buildTemplateSegments(htmlLayout, {
            name: store.name,
            slug: store.slug,
            bio: store.bio,
            logoPath: store.logoPath,
            isOpen: store.isOpen,
            openHoursSummary,
          })
        : null;

    if (typeof parsed.html === "string") {
      if (!parsed.html.trim()) {
        throw new ApiError(400, "Masukkan kode HTML yang ingin dikonversi");
      }
      const { template, notes } = convertHtmlToKataloginTemplate(parsed.html);
      const previewSegments = buildPreviewSegments(template.htmlLayout);
      return okResponse({ template, notes, previewSegments });
    }

    if (parsed.template !== undefined) {
      const validated = themeConfigSchema.parse(parsed.template);
      const template = normalizeStoreTemplate(validated);
      const previewSegments = buildPreviewSegments(template.htmlLayout);
      return okResponse({
        template,
        notes: ["Kode template JSON valid dan siap dipratinjau"],
        previewSegments,
      });
    }

    throw new ApiError(400, "Kirim kode HTML atau objek template JSON");
  } catch (error) {
    return handleApiError(error);
  }
}
