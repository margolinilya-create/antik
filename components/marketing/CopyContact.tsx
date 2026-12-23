"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyContact({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      window.prompt("Скопируйте контакт", value);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-faint transition-colors hover:bg-elevated hover:text-accent"
        aria-label={label}
        title={label}
      >
        {copied ? <Check className="size-4 text-accent" aria-hidden /> : <Copy className="size-4" strokeWidth={1.5} aria-hidden />}
      </button>
      <span className="sr-only" role="status">{copied ? "Скопировано" : ""}</span>
    </>
  );
}
