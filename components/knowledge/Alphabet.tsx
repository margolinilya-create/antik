"use client";

import { ChevronDown } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export function Alphabet({ groups }: { groups: { letter: string }[] }) {
  const [expanded, setExpanded] = useState(false);
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  if (groups.length < 2) return null;
  const current = groups.findIndex((_, i) => "#bukva-" + i === hash);
  return (
    <nav id="alphabet" aria-label="Алфавитный указатель" className="k-alpha" data-expanded={expanded}
      onKeyDown={event => { if (event.key === "Escape") setExpanded(false); }}>
      <a href="#main-content" aria-current={current < 0 ? "location" : undefined} onClick={() => setExpanded(false)}>Все</a>
      {groups.map(({ letter }, i) => (
        <a key={letter} href={`#bukva-${i}`} aria-current={i === current ? "location" : undefined}
          onClick={() => setExpanded(false)}>{letter}</a>
      ))}
      {groups.length > 3 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Скрыть" : "Буквы"} <ChevronDown size={16} aria-hidden />
        </button>
      )}
    </nav>
  );
}
