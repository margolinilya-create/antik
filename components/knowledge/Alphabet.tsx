"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

export function Alphabet({ groups }: { groups: { letter: string }[] }) {
  const [expanded, setExpanded] = useState(false);
  if (groups.length < 2) return null;
  return (
    <nav id="alphabet" aria-label="Алфавитный указатель" className="k-alpha" data-expanded={expanded}>
      <a href="#alphabet" onClick={() => setExpanded(false)}>Все</a>
      {groups.map(({ letter }, i) => (
        <a key={letter} href={`#bukva-${i}`} onClick={() => setExpanded(false)}>{letter}</a>
      ))}
      {groups.length > 5 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Скрыть" : "Буквы"} <ChevronDown size={14} aria-hidden />
        </button>
      )}
    </nav>
  );
}
