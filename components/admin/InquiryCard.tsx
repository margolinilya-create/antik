import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { formatDateTimeMsk, formatPrice, statusLabel } from "@/lib/format";
import { imageUrl } from "@/lib/supabase/storage";
import { describeAttribution } from "@/lib/attribution";
import { itemHasPublicPage } from "@/lib/admin/public-page";
import { INQUIRY_TYPE_LABEL, inquirySourceLabel } from "@/lib/admin/labels";
import { InquiryStatusSelect } from "./InquiryStatusSelect";
import { InquiryContacts } from "./InquiryContacts";
import { InquiryNote } from "./InquiryNote";
import { InquiryReservation } from "./InquiryReservation";
import type { AdminInquiry, LinkedItem } from "@/lib/queries/admin";
import type { InquiryType, Currency } from "@/types/database";

const rub = (n: number) => n.toLocaleString("ru-RU") + " ₽";

function snapshotPrice(value: number, currency?: Currency) {
  return currency ? formatPrice(value, currency) : value.toLocaleString("ru-RU") + " (валюта не указана)";
}

function CurrentItem({ item, back }: { item: LinkedItem; back: string }) {
  const description = [item.maker, item.dating, item.price != null && formatPrice(item.price, item.currency)]
    .filter(Boolean).join(" · ");
  return (
    <li>
      {item.image && <Image src={imageUrl(item.image)} width={82} height={82} alt="" className="object-contain" />}
      <div>
        <Link href={`/admin/items/${item.id}/edit?from=${encodeURIComponent(back)}`} className="iq-edit">
          {item.title_ru} <ArrowUpRight size={14} />
        </Link>
        {description && <p>{description}</p>}
        <p data-status={item.status}>
          {statusLabel[item.status]}
          {item.reserved_here && " · резерв этой заявки"}
          {!item.reserved_here && item.held_by && (
            <> · <Link href={`/admin/inquiries?id=${item.held_by}`} className="underline">другая заявка</Link></>
          )}
        </p>
      </div>
      {itemHasPublicPage(item.status) && (
        <Link href={`/item/${item.slug}`} prefetch={false} target="_blank" rel="noopener noreferrer"
          aria-label={"Открыть на сайте — " + item.title_ru} title="Открыть на сайте" className="iq-public">
          <ExternalLink size={16} />
        </Link>
      )}
    </li>
  );
}

function missingItems(q: AdminInquiry): string[] {
  const missing: string[] = [];
  if (q.invalid_snapshot) missing.push("неполная запись корзины");
  if (q.item_id && !q.linked_items.some((i) => i.id === q.item_id)) missing.push(q.item?.title_ru ?? "предмет заявки");
  for (const snapshot of q.items_snapshot ?? []) {
    const found = q.linked_items.some((i) => snapshot.item_id
      ? i.id === snapshot.item_id.toLowerCase()
      : i.slug === snapshot.slug || i.prior_slugs?.includes(snapshot.slug));
    if (!found) missing.push(snapshot.title || snapshot.slug);
  }
  return missing;
}

export function InquiryCard({
  q, linkedItemsFailed, listHref = "/admin/inquiries", selfHref = "/admin/inquiries?id=" + q.id,
}: { q: AdminInquiry; linkedItemsFailed: boolean; listHref?: string; selfHref?: string }) {
  const source = inquirySourceLabel(q.source);
  const interest = new URLSearchParams({ add: "1", inquiry: q.id });
  const interestItem = q.item_id ?? (q.linked_items.length === 1 ? q.linked_items[0].id : null);
  if (interestItem) interest.set("item", interestItem);
  const attribution = describeAttribution(q.attribution);
  const snapshot = q.items_snapshot;
  const currencies = new Set(snapshot?.filter((item) => item.price != null).map((item) => item.currency));
  const hasItems = Boolean(q.item_id || snapshot?.length || q.invalid_snapshot || q.linked_items.length);
  return (
    <article data-inquiry={q.id} className="iq-card" aria-label="Заявка">
      <div className="iq-card-top">
        <Link className="iq-back" href={listHref} scroll={false} aria-label="Назад к заявкам"><ArrowLeft size={22} />Заявки</Link>
        <time dateTime={q.created_at}>{formatDateTimeMsk(q.created_at)} МСК</time>
        <InquiryStatusSelect id={q.id} status={q.status} updatedAt={q.updated_at}
          soldHere={q.linked_items.some((i) => i.sold_here || i.sale_needs_review)} reservedHere={q.linked_items.some((i) => i.reserved_here)}
          failed={hasItems && linkedItemsFailed} />
      </div>
      <div className="iq-body">
        <div className="iq-person">
          <div>
            {q.inquiry_no && <p className="iq-number">Заявка № {q.inquiry_no}</p>}
            <h2>{q.customer_name}</h2>
            <Link prefetch={false} href={"/admin/interests?" + interest} className="iq-interest">
              Добавить в интересанты
            </Link>
          </div>
          <InquiryContacts phone={q.phone} email={q.email} telegram={q.telegram} />
        </div>

        <div className="iq-message">
          <h3>{INQUIRY_TYPE_LABEL[q.type as InquiryType] ?? q.type}
            {q.type === "offer" && q.offer_amount != null && " · " + rub(q.offer_amount)}
          </h3>
          {q.message_ru && <p className="whitespace-pre-wrap">{q.message_ru}</p>}
        </div>

        {snapshot && snapshot.length > 0 && (
          <div className="iq-snapshot">
            <p>Корзина ({snapshot.length}) при обращении{q.total_estimate != null && currencies.size === 1 && " · ориентир " + snapshotPrice(q.total_estimate, [...currencies][0])}</p>
            <ul>{snapshot.map((it, i) => <li key={i}>{it.title}{it.price != null && " — " + snapshotPrice(it.price, it.currency)}</li>)}</ul>
          </div>
        )}
        {linkedItemsFailed && q.item && <p>{q.item.title_ru}</p>}
        {hasItems && (
          <InquiryReservation inquiryId={q.id} items={q.linked_items} updatedAt={q.updated_at}
            failed={linkedItemsFailed} missing={missingItems(q)} status={q.status}>
            {q.linked_items.map((i) => <CurrentItem item={i} back={selfHref} key={i.id} />)}
          </InquiryReservation>
        )}

        <InquiryNote id={q.id} note={q.admin_note} updatedAt={q.updated_at} />
        {(source || attribution) && (
          <p className="iq-source">Источник <strong>{source}</strong>{source && attribution && " · "}{attribution}</p>
        )}
      </div>
    </article>
  );
}
