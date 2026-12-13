import Link from "next/link";
import {
  COLLECTORS_PATH,
  KNOWLEDGE_SECTIONS,
  type KnowledgeSection,
} from "@/lib/knowledge/navigation";

/** Общая навигация разделов знаний; active обозначает раздел, включая его вложенные страницы. */
export function KnowledgeNav({ active }: { active?: KnowledgeSection }) {
  return (
    <nav aria-label="Разделы для коллекционера" className="space-y-3">
      <Link
        href={COLLECTORS_PATH}
        className="inline-flex min-h-6 items-center text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
      >
        Коллекционеру
      </Link>
      <ul className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        {KNOWLEDGE_SECTIONS.map((section) => (
          <li key={section.id} className="min-w-0">
            <Link
              href={section.href}
              aria-current={active === section.id ? "location" : undefined}
              className={`relative flex min-h-11 items-center justify-center px-3 py-3 text-center text-sm transition-colors hover:bg-surface hover:text-ink focus-visible:z-10 ${
                active === section.id ? "bg-surface font-medium text-ink" : "bg-bg text-muted"
              }`}
            >
              {section.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
