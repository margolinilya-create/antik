import { conditionLabel } from "@/lib/format";
import type { ConditionGrade, ItemStatus } from "@/types/database";
import { RequestMediaLink } from "./RequestMediaLink";

/** «Состояние»: оценка и честное описание; у непроданного — запрос фото и отчёта. */
export function ConditionReport({
  grade,
  note,
  status,
}: {
  grade: ConditionGrade | null;
  note: string | null;
  status: ItemStatus;
}) {
  const text = note?.trim();
  if (!grade && !text) return null;
  return (
    <section aria-labelledby="sostoyanie" className="max-w-3xl">
      <h2 id="sostoyanie" className="mb-3 font-display text-xl font-medium tracking-tight">
        Состояние
      </h2>
      <div className="gold-rule mb-4 w-16" />
      {grade && <p className="eyebrow mb-3 text-accent">{conditionLabel[grade]}</p>}
      {text && <p className="whitespace-pre-line leading-relaxed text-ink/80">{text}</p>}
      {status !== "sold" && (
        <p className="mt-5">
          <RequestMediaLink>Запросить фото и отчёт о состоянии</RequestMediaLink>
        </p>
      )}
    </section>
  );
}
