import { CONFIDENCE } from "@/lib/reference/vocab";
import type { Confidence } from "@/lib/reference/types";

const TONE: Record<Confidence, string> = {
  high: "border-accent/50 text-accent",
  medium: "border-line text-ink",
  low: "border-dashed border-line text-muted",
};

/** Уровень достоверности датировки — с расшифровкой, что он значит. */
export function ConfidenceBadge({ level }: { level: Confidence }) {
  const c = CONFIDENCE[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[0.7rem] ${TONE[level]}`}
      title={c.hint}
    >
      Достоверность: {c.label.toLowerCase()}
      <span className="sr-only"> — {c.hint}</span>
    </span>
  );
}
