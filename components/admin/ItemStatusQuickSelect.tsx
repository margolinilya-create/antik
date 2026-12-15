"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setItemStatus } from "@/app/(admin)/admin/actions";
import { itemHasPublicPage } from "@/lib/admin/public-page";
import { statusLabel } from "@/lib/format";
import type { ItemStatus } from "@/types/database";

const STATUSES: [ItemStatus, string][] = [
  ["draft", "Черновик"],
  ["in_stock", "В наличии"],
  ["reserved", "В резерве"],
  ["sold", "Продано"],
  ["archived", "Архив"],
];
const SOLD_ACTIONS: [ItemStatus, string][] = [
  ["sold", "Продано"],
  ["in_stock", "Вернуть в продажу"],
];

const CONFIRM: Partial<Record<ItemStatus, (title: string) => string>> = {
  archived: (t) => `Перевести «${t}» в «Архив»? Предмет уйдёт с витрины, его адрес будет вести в раздел.`,
  draft: (t) => `Вернуть «${t}» в «Черновик»? Предмет уйдёт с витрины.`,
};

export function ItemStatusQuickSelect({
  id,
  slug,
  title,
  status,
  updatedAt,
}: {
  id: string;
  slug: string;
  title: string;
  status: ItemStatus;
  updatedAt: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Awaited<ReturnType<typeof setItemStatus>>>({});

  return (
    <>
      <select
        key={updatedAt}
        defaultValue={status}
        disabled={pending}
        aria-label={`Статус: ${title}`}
        onChange={(e) => {
          const el = e.currentTarget;
          const value = el.value as ItemStatus;
          const returning = status === "sold" && value === "in_stock";
          const question = returning
            ? `Отменить продажу «${title}»? Предмет снова можно будет приобрести на витрине.`
            : !itemHasPublicPage(status) && itemHasPublicPage(value)
              ? `Опубликовать «${title}» на витрине со статусом «${statusLabel[value]}»?`
              : CONFIRM[value]?.(title);
          if (question && !confirm(question)) {
            el.value = status;
            return;
          }
          start(async () => {
            try {
              const res = await setItemStatus(id, slug, value, updatedAt, returning);
              setResult(res);
              if (res.error) el.value = status;
              router.refresh();
            } catch {
              el.value = status;
              setResult({ error: "Нет ответа от сервера. Обновите список и проверьте статус." });
            }
          });
        }}
        className="min-h-10 max-w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
      >
        {(status === "sold" ? SOLD_ACTIONS : STATUSES).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      {result.error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {result.error}
          {result.conflict && ` Сейчас «${statusLabel[result.conflict.status]}».`}
          {result.links?.map(({ href, label }) => (
            <Link key={href} href={href} className="block underline">{label}</Link>
          ))}
        </p>
      )}
    </>
  );
}
