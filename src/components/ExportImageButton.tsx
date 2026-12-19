"use client";

import { useState } from "react";
import { Check, Download, Loader2 } from "lucide-react";

interface ExportImageButtonProps {
  onExport: () => Promise<"shared" | "downloaded">;
  label?: string;
}

export function ExportImageButton({ onExport, label = "PNG" }: ExportImageButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");

  async function handleClick() {
    if (status === "loading") return;
    setStatus("loading");
    try {
      await onExport();
      setStatus("done");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("idle");
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={status === "loading"}
      aria-label="Export gambar PNG"
      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold uppercase tracking-wider transition-colors ${
        status === "done"
          ? "border-primary bg-primary/15 text-primary"
          : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
      }`}
    >
      {status === "loading" ? (
        <Loader2 className="size-4 animate-spin" />
      ) : status === "done" ? (
        <Check className="size-4" />
      ) : (
        <Download className="size-4" />
      )}
      <span>{status === "done" ? "Tersimpan" : label}</span>
    </button>
  );
}
