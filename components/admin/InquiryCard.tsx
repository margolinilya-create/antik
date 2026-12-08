import Link from "next/link";
import { formatDateTimeMsk } from "@/lib/format";
import { describeAttribution } from "@/lib/attribution";
import { INQUIRY_TYPE_LABEL, inquirySourceLabel } from "@/lib/admin/labels";
import { InquiryStatusSelect } from "@/components/admin/InquiryStatusSelect";
import { InquiryNote } from "@/components/admin/InquiryNote";
import { InquiryReservation } from "@/components/admin/InquiryReservation";
import type { AdminInquiry } from "@/lib/queries/admin";
import type { InquiryType } from "@/types/database";

/** Заявка ссылается на предметы каталога (предмет или снимок корзины) — у неё есть блок резерва. */
const referencesItems = (q: AdminInquiry) => Boolean(q.item_id) || (q.items_snapshot?.length ?? 0) > 0;

const rub = (n: number) => `${n.toLocaleString("ru-RU")} ₽`;

/** Телефон для tel: — цифры и ведущий «+». */
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "")}`;

/** Ник Telegram (с «@» или без) → ссылка t.me; другое (номер, ссылка с мусором) — текстом. */
function telegramHref(v: string): string | null {
  const m = v.trim().match(/^@?([A-Za-z0-9_]{5,32})$/);
  return m ? `https://t.me/${m[1]}` : null;
}

const linkCls = "underline underline-offset-2 hover:text-stone-900";

/** Контакты — ссылками: с телефона владелец звонит и пишет одним касанием (C-17). */
function Contacts({ q }: { q: AdminInquiry }) {
  const parts: React.ReactNode[] = [];
  if (q.phone) parts.push(<a key="p" href={telHref(q.phone)} className={linkCls}>{q.phone}</a>);
  if (q.email) parts.push(<a key="e" href={`mailto:${q.email}`} className={linkCls}>{q.email}</a>);
  if (q.telegram) {
    const href = telegramHref(q.telegram);
    parts.push(
      href ? (
        <a key="t" href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>
          {q.telegram}
        </a>
      ) : (
        <span key="t">{q.telegram}</span>
      ),
    );
  }
  if (parts.length === 0) return <>—</>;
  return <>{parts.flatMap((p, i) => (i === 0 ? [p] : [" · ", p]))}</>;
}

/**
 * Карточка заявки в инбоксе. Слова владельца (C-17): корзина — «Приобрести» и «Корзина (N)», без
 * «Подборки»; ориентир и цены — только если они есть (все цены «по запросу» — их нет); вместо id
 * формы — где она на сайте; после «Продано» статус заблокирован на «Сделке» (C-18).
 */
export function InquiryCard({ q, linkedItemsFailed }: { q: AdminInquiry; linkedItemsFailed: boolean }) {
  const source = inquirySourceLabel(q.source);
  const attribution = describeAttribution(q.attribution);
  const soldHere = !linkedItemsFailed && q.linked_items.some((i) => i.sold_here);
  return (
    <div data-inquiry={q.id} className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            {q.customer_name}{" "}
            <span className="ml-1 rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-700">
              {INQUIRY_TYPE_LABEL[q.type as InquiryType] ?? q.type}
            </span>
            {source && <span className="ml-1 text-xs text-stone-600">· {source}</span>}
          </p>
          <p className="mt-1 break-words text-sm text-stone-600">
            <Contacts q={q} />
          </p>
          {attribution && <p className="mt-1 text-xs text-stone-600">Источник: {attribution}</p>}

          {q.type === "offer" && (
            <p className="mt-2 text-sm font-medium text-stone-800">
              Предложение: {q.offer_amount != null ? rub(q.offer_amount) : "—"}
            </p>
          )}

          {q.item && (
            <p className="mt-2 text-sm">
              Предмет:{" "}
              <Link
                href={`/item/${q.item.slug}`}
                prefetch={false}
                target="_blank"
                className="text-stone-900 underline underline-offset-2 hover:text-stone-600"
              >
                {q.item.title_ru}
              </Link>
            </p>
          )}

          {q.items_snapshot && q.items_snapshot.length > 0 && (
            <div className="mt-2 text-sm text-stone-700">
              <p className="text-xs uppercase tracking-wide text-stone-600">
                Корзина ({q.items_snapshot.length})
                {q.total_estimate != null && ` · ориентир ${rub(q.total_estimate)}`}
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {q.items_snapshot.map((it, i) => (
                  <li key={i}>
                    <Link href={`/item/${it.slug}`} target="_blank" prefetch={false} className="hover:underline">
                      {it.title}
                    </Link>
                    {it.price != null && ` — ${rub(it.price)}`}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {q.message_ru && (
            <p className="mt-2 max-w-2xl whitespace-pre-line text-sm text-stone-700">{q.message_ru}</p>
          )}
          <p className="mt-2 text-xs text-stone-600">{formatDateTimeMsk(q.created_at)}</p>
        </div>
        <InquiryStatusSelect key={q.status} id={q.id} status={q.status} soldHere={soldHere} />
      </div>

      {linkedItemsFailed
        ? referencesItems(q) && <InquiryReservation inquiryId={q.id} items={[]} failed />
        : q.linked_items.length > 0 && <InquiryReservation inquiryId={q.id} items={q.linked_items} />}

      <InquiryNote id={q.id} note={q.admin_note} />
    </div>
  );
}
