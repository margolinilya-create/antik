"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

/**
 * Точка входа в поиск по сайту: лупа в шапке → оверлей с полем → /search.
 * Оверлей, а не постоянная строка, — чтобы шапка осталась витринной и
 * одинаковой на десктопе и в мобильном.
 */
export function SearchOverlay({ onOpen }: { onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  // Native modality makes the page behind the search inert; preserve its scroll lock.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open]);

  function keepFocus(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab") return;
    if (e.shiftKey && document.activeElement === inputRef.current) {
      e.preventDefault();
      closeRef.current?.focus();
    } else if (!e.shiftKey && document.activeElement === closeRef.current) {
      e.preventDefault();
      inputRef.current?.focus();
    }
  }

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
        aria-haspopup="dialog"
        aria-controls="site-search"
        className="flex size-11 items-center justify-center text-ink transition-colors hover:text-accent"
      >
        <Search className="size-5" aria-hidden />
      </button>

      <dialog
        ref={dialogRef}
        id="site-search"
        aria-modal="true"
        aria-label="Поиск по сайту"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        onKeyDown={keepFocus}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overscroll-contain border-0 bg-ink/40 p-0 text-ink backdrop:bg-transparent"
      >
        <div className="border-b border-line bg-bg">
          <form
            onSubmit={submit}
            role="search"
            aria-label="Поиск по сайту"
            className="mx-auto flex max-w-[1320px] items-center gap-4 px-5 py-5"
          >
            <Search className="size-5 shrink-0 text-faint" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Предмет, бренд, клеймо, термин или статья…"
              maxLength={100}
              aria-label="Поисковый запрос"
              autoComplete="off"
              className="min-h-11 min-w-0 w-full bg-transparent text-lg text-ink placeholder:text-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Закрыть поиск"
              className="flex size-11 shrink-0 items-center justify-center text-muted transition-colors hover:text-ink"
            >
              <X className="size-5" aria-hidden />
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}

