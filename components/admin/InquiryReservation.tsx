"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  cancelInquirySale, markInquirySold, releaseInquiryReservation, reserveFromInquiry,
} from "@/app/(admin)/admin/inquiries/actions";
import { reservationActions } from "@/lib/admin/reservation";
import { formatItemCount } from "@/lib/format";
import type { LinkedItem } from "@/lib/queries/admin";
import type { ActionState } from "@/app/(admin)/admin/actions";

export function InquiryReservation({
  inquiryId, items, updatedAt, failed = false, missing = [], status = "new", children,
}: {
  inquiryId: string;
  items: LinkedItem[];
  updatedAt: string;
  failed?: boolean;
  missing?: string[];
  status?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (failed) return <p className="iq-warning">Предметы заявки не загрузились.</p>;
  const { canReserve, canSettle, blocked, soldHere } = reservationActions(items);
  const incomplete = missing.length > 0 || items.some((i) => i.composition_verified === false);
  const titles = items.map((i) => i.title_ru).join(", ");
  const needsReview = items.some((i) => i.sale_needs_review);
  const canCancel = status === "won" && !needsReview && soldHere && items.every((i) => i.sold_here) && !incomplete;
  const available = (status === "new" || status === "in_progress") && canReserve && !incomplete;
  // В старой заявке резерв может быть частичным. Продать его нельзя,
  // снять можно только с фактически зарезервированных позиций (0036).
  const held = items.filter((i) => i.reserved_here);
  const settle = status === "in_progress" && canSettle && held.length === items.length && !incomplete;

  function act(action: () => Promise<ActionState>, question?: string) {
    if (pending || (question && !confirm(question))) return;
    setError(null);
    start(async () => {
      try {
        const res = await action();
        if (res.error) {
          setError(res.error);
          router.refresh();
        }
      } catch {
        setError("Нет ответа от сервера. Обновите заявку и проверьте доступность предметов.");
      }
    });
  }

  return (
    <section data-reservation aria-label="Доступность сейчас" className="iq-items">
      <div className="iq-products">
        <ul>{children}</ul>
        {(available || canSettle || canCancel) && (
          <div className="iq-actions" aria-busy={pending}>
            {available && (
              <button type="button" className="admin-primary" disabled={pending}
                onClick={() => act(() => reserveFromInquiry(inquiryId, updatedAt, items.map((i) => i.id)))}>
                Зарезервировать{items.length > 1 && " " + formatItemCount(items.length)}
              </button>
            )}
            {settle && (
              <button type="button" className="admin-primary" disabled={pending} onClick={() => act(
                () => markInquirySold(inquiryId, updatedAt, held.map((i) => i.id)),
                "Завершить сделку? " + titles + ". На сайте у предметов появится статус «Продано», а у заявки — «Сделка».",
              )}>Продано</button>
            )}
            {canSettle && (
              <button type="button" disabled={pending} onClick={() => act(
                () => releaseInquiryReservation(inquiryId, updatedAt, held.map((i) => i.id)),
                "Снять резерв? В наличие вернутся только эти предметы — " + held.map((i) => i.title_ru).join(", ") + ". Заявка останется в работе.",
              )}>Снять резерв</button>
            )}
            {canCancel && (
              <button type="button" disabled={pending} onClick={() => act(
                () => cancelInquirySale(inquiryId, updatedAt, items.map((i) => i.id)),
                "Отменить продажу? " + titles + ". Весь состав снова будет доступен для покупки на сайте. Заявка вернётся в работу без резерва.",
              )}>Вернуть в продажу</button>
            )}
          </div>
        )}
      </div>
      {needsReview && <p className="iq-warning">Старая продажа. Перед возвратом в продажу нужно сверить историю сделки.</p>}
      {soldHere && !needsReview && <p>Продано по этой заявке.</p>}
      {!needsReview && (incomplete || (canSettle && !settle)) && (
        <p className="iq-warning">
          Сверьте состав заявки.{missing.length > 0 && " Не удалось подтвердить — " + missing.join(", ") + "."}
          {canSettle && " Сейчас можно только снять резерв."}
        </p>
      )}
      {!needsReview && blocked.length > 0 && <p className="iq-warning">Нет в наличии — {blocked.map((i) => i.title_ru).join(", ")}.</p>}
      {error && <p className="text-red-700" role="alert">{error}</p>}
    </section>
  );
}
