"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { copyTextSafely } from "@/lib/client-utils";

export function CopyButton({
  value,
  label = "Salin",
  copiedLabel = "Tersalin",
  className = "",
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyTextSafely(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-muted)] ${className}`}
    >
      {copied ? (
        <>
          <Check size={14} weight="bold" className="text-[var(--accent)]" />
          <span className="text-[var(--accent)]">{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy size={14} />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
