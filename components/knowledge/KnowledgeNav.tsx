import Link from "next/link";
import {
  KNOWLEDGE_SECTIONS,
  type KnowledgeSection,
} from "@/lib/knowledge/navigation";

/** Общая навигация разделов знаний; active обозначает раздел, включая его вложенные страницы. */
export function KnowledgeNav({ active }: { active?: KnowledgeSection }) {
  return (
    <nav aria-label="Разделы для коллекционера" className="space-y-3">
      <ul className="flex justify-between sm:grid sm:grid-cols-4 border-y border-line">
        {KNOWLEDGE_SECTIONS.map((section) => (
          <li key={section.id} className="min-w-0">
            <Link
              href={section.href}
              aria-current={active === section.id ? "location" : undefined}
              className={`relative flex min-h-12 sm:min-h-11 items-center justify-center px-0.5 text-center text-[15px] max-[361px]:text-sm sm:text-sm transition-colors hover:bg-surface hover:text-ink focus-visible:z-10 ${
                active === section.id ? "border-b-2 border-accent font-semibold text-accent" : "bg-bg text-muted"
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
