"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

interface ShareButtonProps {
  path?: string;
  label?: string;
}

export function ShareButton({ path, label }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = path ? `${window.location.origin}${path}` : window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin link ini:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label="Salin link"
      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
        copied
          ? "border-primary bg-primary/15 text-primary"
          : "border-border bg-surface text-text-muted hover:border-primary/50 hover:text-text"
      }`}
    >
      {copied ? (
        <>
          <Check className="size-4" />
          <span>Disalin!</span>
        </>
      ) : (
        <>
          <Share2 className="size-4" />
          {label && <span>{label}</span>}
        </>
      )}
    </button>
  );
}
