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

export function ItemStatusQuickSelect({
  id,
  slug,
  status,
}: {
  id: string;
  slug: string;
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
        onChange={(e) => {
          const el = e.currentTarget;
          const value = el.value as ItemStatus;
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
