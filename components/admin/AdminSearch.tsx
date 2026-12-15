"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";

export function AdminSearch() {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, []);
  return (
    <form action="/admin/items" role="search" aria-label="Быстрый поиск предмета" className="admin-search">
      <button type="submit" aria-label="Искать в предметах"><Search size={18} strokeWidth={1.6} /></button>
      <input ref={input} type="search" name="q" maxLength={100} aria-label="Название предмета" placeholder="Поиск по предметам" required />
      <kbd aria-hidden>⌘ K</kbd>
    </form>
  );
}
