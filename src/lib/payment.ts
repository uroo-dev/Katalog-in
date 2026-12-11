export interface BankAccountInfo {
  id: string;
  bank: string;
  accountNo: string;
  accountName: string;
}

export interface StorePaymentInfo {
  accounts: BankAccountInfo[];
  qrisCode: string | null;
  qrisPath: string | null;
  note: string | null;
}

/**
 * Normalizes both legacy single-account payment_info JSON
 * and multi-account + QRIS code payment_info JSON safely.
 */
export function normalizePaymentInfo(raw: unknown): StorePaymentInfo {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { accounts: [], qrisCode: null, qrisPath: null, note: null };
  }

  const obj = raw as Record<string, unknown>;
  const accounts: BankAccountInfo[] = [];

  if (Array.isArray(obj.accounts)) {
    obj.accounts.forEach((entry, idx) => {
      if (!entry || typeof entry !== "object") return;
      const item = entry as Record<string, unknown>;
      const bank = typeof item.bank === "string" ? item.bank.trim() : "";
      const accountNo =
        typeof item.accountNo === "string"
          ? item.accountNo.trim()
          : typeof item.account_no === "string"
          ? item.account_no.trim()
          : "";
      const accountName =
        typeof item.accountName === "string"
          ? item.accountName.trim()
          : typeof item.account_name === "string"
          ? item.account_name.trim()
          : "";

      if (bank && accountNo) {
        accounts.push({
          id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `acc-${idx}`,
          bank,
          accountNo,
          accountName,
        });
      }
    });
  } else {
    // Legacy single-account structure compatibility
    const bank = typeof obj.bank === "string" ? obj.bank.trim() : "";
    const accountNo =
      typeof obj.account_no === "string"
        ? obj.account_no.trim()
        : typeof obj.accountNo === "string"
        ? obj.accountNo.trim()
        : "";
    const accountName =
      typeof obj.account_name === "string"
        ? obj.account_name.trim()
        : typeof obj.accountName === "string"
        ? obj.accountName.trim()
        : "";

    if (bank && accountNo) {
      accounts.push({
        id: "acc-0",
        bank,
        accountNo,
        accountName,
      });
    }
  }

  const qrisCode =
    typeof obj.qrisCode === "string" && obj.qrisCode.trim()
      ? obj.qrisCode.trim()
      : typeof obj.qris_code === "string" && obj.qris_code.trim()
      ? obj.qris_code.trim()
      : null;

  const qrisPath =
    typeof obj.qrisPath === "string" && obj.qrisPath.trim()
      ? obj.qrisPath.trim()
      : typeof obj.qris_path === "string" && obj.qris_path.trim()
      ? obj.qris_path.trim()
      : null;

  const note =
    typeof obj.note === "string" && obj.note.trim() ? obj.note.trim() : null;

  return {
    accounts,
    qrisCode,
    qrisPath,
    note,
  };
}

/**
 * Checks if a string looks like an EMVCo QRIS payload (starts with 000201).
 */
export function isLikelyEmvQris(code: string): boolean {
  const trimmed = code.trim();
  return trimmed.startsWith("000201") && trimmed.length >= 30;
}
