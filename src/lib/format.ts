/**
 * Formats an integer Rupiah amount without space after Rp (e.g. Rp25.000) per PRD NF-3.
 */
export function formatRupiah(amount: number): string {
  const safe = Math.round(amount);
  const formatted = new Intl.NumberFormat("id-ID").format(Math.abs(safe));
  return safe < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

/**
 * Formats a Date in Asia/Jakarta (WIB) timezone per PRD NF-3.
 */
export function formatWibDateTime(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);
  return `${formatted} WIB`;
}

/**
 * Masks a 62... WhatsApp number for public order status privacy (PRD NF-6).
 */
export function maskWaNumber(wa: string): string {
  if (wa.length <= 7) return "****";
  return `${wa.slice(0, 5)}****${wa.slice(-3)}`;
}

/**
 * Masks a buyer name for public order status privacy (PRD NF-6).
 */
export function maskBuyerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Pembeli";
  const first = parts[0];
  if (parts.length === 1) {
    return first.length <= 2 ? `${first[0]}*` : `${first.slice(0, 2)}${"*".repeat(Math.min(4, first.length - 2))}`;
  }
  return `${first} ${parts[1][0]}.`;
}
