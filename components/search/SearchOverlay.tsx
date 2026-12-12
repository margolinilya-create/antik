"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

/**
 * Точка входа в поиск по сайту: лупа в шапке → оверлей с полем → /search.
 * Оверлей, а не постоянная строка, — чтобы шапка осталась витринной и
 * одинаковой на десктопе и в мобильном.
 */
export function SearchOverlay({ onOpen, triggerRef }: { onOpen?: () => void; triggerRef?: Ref<HTMLButtonElement> }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // While the overlay is open: autofocus, close on Escape, lock body scroll.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
        aria-label="Поиск по сайту"
        aria-expanded={open}
        className="flex size-6 items-center justify-center text-muted transition-colors hover:text-ink"
      >
        <Search className="size-5" aria-hidden />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Поиск по сайту"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-ink/40"
        >
          <div onClick={(e) => e.stopPropagation()} className="border-b border-line bg-bg">
            <form
              onSubmit={submit}
              role="search"
              className="mx-auto flex max-w-[1320px] items-center gap-4 px-5 py-5"
            >
              <Search className="size-5 shrink-0 text-faint" aria-hidden />
              <input
                ref={inputRef}
                type="search"
                name="q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Поиск по предметам и журналу"
                aria-label="Поисковый запрос"
                className="w-full bg-transparent text-lg text-ink outline-none placeholder:text-faint"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Закрыть поиск"
                className="flex size-6 shrink-0 items-center justify-center text-muted transition-colors hover:text-ink"
              >
                <X className="size-5" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

