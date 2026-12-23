export function Alphabet({ groups }: { groups: { letter: string }[] }) {
  if (groups.length < 2) return null;
  return (
    <nav aria-label="Алфавитный указатель" className="flex flex-wrap gap-1 border-y border-line py-3">
      {groups.map(({ letter }, i) => (
        <a key={letter} href={`#bukva-${i}`} className="inline-flex size-11 items-center justify-center font-display text-lg hover:bg-surface hover:text-accent">
          {letter}
        </a>
      ))}
    </nav>
  );
}
