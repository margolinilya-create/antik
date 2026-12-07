"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  markInquirySold,
  releaseInquiryReservation,
  reserveFromInquiry,
} from "@/app/(admin)/admin/inquiries/actions";
import { reservationActions } from "@/lib/admin/reservation";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type { LinkedItem } from "@/lib/queries/admin";
import type { ActionState } from "@/app/(admin)/admin/actions";

const btn = "rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-60";

/**
 * Резерв из заявки. `failed` — RPC `inquiry_linked_items` не ответил: предметов заявки мы не
 * знаем, поэтому кнопок нет (резерв вслепую нельзя), а вместо списка — заметка.
 */
export function InquiryReservation({
  inquiryId,
  items,
  failed = false,
}: {
  inquiryId: string;
  items: LinkedItem[];
  failed?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { canReserve, canSettle, blocked, soldHere } = failed
    ? { canReserve: false, canSettle: false, blocked: [], soldHere: false }
    : reservationActions(items);

  function act(action: (id: string) => Promise<ActionState>, question?: string) {
    if (question && !confirm(question)) return;
    setError(null);
    start(async () => {
      const res = await action(inquiryId);
      if (res.error) setError(res.error);
      router.refresh();
    });
  }

  return (
    <div data-reservation className="mt-3 rounded-md border border-stone-200 bg-stone-50 p-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-600">Предметы заявки</p>
      {failed && <p className="text-sm text-stone-600">Предметы заявки не загрузились.</p>}
      <ul className="space-y-1 text-sm">
        {(failed ? [] : items).map((i) => (
          <li key={i.id} className="flex items-center gap-2">
            <Link href={`/admin/items/${i.id}/edit`} className="hover:underline">{i.title_ru}</Link>
            <StatusBadge status={i.status} />
            {i.reserved_here && <span className="text-xs text-stone-600">резерв этой заявки</span>}
            {i.sold_here && <span className="text-xs text-stone-600">продано по этой заявке</span>}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canReserve && (
          <button type="button" disabled={pending} onClick={() => act(reserveFromInquiry)}
            className={`${btn} bg-stone-900 text-white hover:bg-stone-700`}>
            Зарезервировать
          </button>
        )}
        {canSettle && (
          <>
            <button type="button" disabled={pending}
              onClick={() => act(markInquirySold, "Отметить проданным? Предмет останется на сайте со статусом «Продано».")}
              className={`${btn} bg-stone-900 text-white hover:bg-stone-700`}>
              Продано
            </button>
            <button type="button" disabled={pending}
              onClick={() => act(releaseInquiryReservation, "Снять резерв? Предмет снова будет в наличии.")}
              className={`${btn} border border-stone-300 bg-white text-stone-700 hover:bg-stone-100`}>
              Снять резерв
            </button>
          </>
        )}
        {soldHere && blocked.length === 0 && <p className="text-sm text-stone-600">Продано по этой заявке.</p>}
        {!canReserve && !canSettle && blocked.length > 0 && (
          <p className="text-sm text-stone-600">
            Резерв недоступен: {blocked.map((i) => i.title_ru).join(", ")} — не в наличии.
          </p>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
