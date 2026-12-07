"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setItemStatus } from "@/app/(admin)/admin/actions";
import type { ItemStatus } from "@/types/database";

const STATUSES: [ItemStatus, string][] = [
  ["draft", "Черновик"],
  ["in_stock", "В наличии"],
  ["reserved", "В резерве"],
  ["sold", "Продано"],
  ["archived", "Архив"],
];

/**
 * Смены, которые снимают предмет с витрины (архив пишет редирект старого адреса), — только после
 * подтверждения (C-10). Остальные (в наличии, резерв, продано) безвредны и идут сразу.
 */
const CONFIRM: Partial<Record<ItemStatus, (title: string) => string>> = {
  archived: (t) => `Перевести «${t}» в «Архив»? Предмет уйдёт с витрины, его адрес будет вести в раздел.`,
  draft: (t) => `Вернуть «${t}» в «Черновик»? Предмет уйдёт с витрины.`,
};

export function ItemStatusQuickSelect({
  id,
  slug,
  title,
  status,
}: {
  id: string;
  slug: string;
  /** Название предмета: имя списка для чтения с экрана и текст подтверждения. */
  title: string;
  status: ItemStatus;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <select
        defaultValue={status}
        disabled={pending}
        aria-label={`Статус: ${title}`}
        onChange={(e) => {
          const el = e.currentTarget;
          const value = el.value as ItemStatus;
          const question = CONFIRM[value]?.(title);
          if (question && !confirm(question)) {
            el.value = status; // «Отмена» — прежний статус, действия нет
            return;
          }
          start(async () => {
            const res = await setItemStatus(id, slug, value);
            setError(res.error ?? null);
            if (res.error) el.value = status; // отказ — возвращаем прежний статус в списке
            router.refresh();
          });
        }}
        className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs outline-none focus:border-stone-500 disabled:opacity-50"
      >
        {STATUSES.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
