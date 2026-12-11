import { formatRupiah } from "@/lib/format";
import type { FulfillmentType } from "@/lib/validators";

export interface StockBadge {
  status: "available" | "low" | "out";
  label: string;
}

/**
 * Maps variant stock to buyer-facing status per PRD F-C5.
 */
export function getStockBadge(stock: number | null): StockBadge {
  if (stock === null) {
    return { status: "available", label: "Tersedia" };
  }
  if (stock <= 0) {
    return { status: "out", label: "Habis" };
  }
  if (stock <= 5) {
    return { status: "low", label: `Sisa ${stock}` };
  }
  return { status: "available", label: "Tersedia" };
}

export interface WhatsAppOrderItem {
  productName: string;
  variantName: string;
  qty: number;
  lineTotal: number;
}

export interface BuildWhatsAppCheckoutInput {
  storeName: string;
  storeWaNumber: string;
  items: WhatsAppOrderItem[];
  total: number;
  buyerName: string;
  fulfillment: FulfillmentType;
  address?: string | null;
  note?: string | null;
  orderCode: string;
  statusUrl: string;
}

/**
 * Formats the checkout WhatsApp message following PRD section 11 template.
 */
export function buildCheckoutWhatsAppMessage(input: BuildWhatsAppCheckoutInput): string {
  const lines = input.items.map((item, idx) => {
    const showVariant = item.variantName && item.variantName !== "Standar";
    const label = showVariant
      ? `${item.productName} (${item.variantName})`
      : item.productName;
    return `${idx + 1}. ${label} x${item.qty} = ${formatRupiah(item.lineTotal)}`;
  });

  const fulfillmentLine =
    input.fulfillment === "pickup"
      ? "Ambil di tempat"
      : `Dikirim ke: ${input.address?.trim() || "-"}`;

  const noteLine = input.note?.trim() ? input.note.trim() : "-";

  return [
    `Halo ${input.storeName}, saya mau pesan:`,
    "",
    ...lines,
    "",
    `Total: ${formatRupiah(input.total)}`,
    `Nama: ${input.buyerName}`,
    `Pengambilan: ${fulfillmentLine}`,
    `Catatan: ${noteLine}`,
    "",
    `Kode order: ${input.orderCode}`,
    `Status: ${input.statusUrl}`,
  ].join("\n");
}

/**
 * Builds the encoded https://wa.me/{62...}?text=... URL preserving newlines and emojis (PRD AC-4).
 */
export function buildCheckoutWhatsAppUrl(input: BuildWhatsAppCheckoutInput): string {
  const message = buildCheckoutWhatsAppMessage(input);
  return `https://wa.me/${input.storeWaNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds the pre-filled product inquiry WhatsApp URL for PRD F-C7.
 */
export function buildProductInquiryWhatsAppUrl(params: {
  storeName: string;
  storeWaNumber: string;
  productName: string;
  productUrl: string;
}): string {
  const message = [
    `Halo ${params.storeName}, saya mau tanya tentang produk:`,
    `${params.productName}`,
    params.productUrl,
  ].join("\n");

  return `https://wa.me/${params.storeWaNumber}?text=${encodeURIComponent(message)}`;
}
