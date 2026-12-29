import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { formatDateTimeMsk, formatPrice, statusLabel } from "@/lib/format";
import { imageUrl } from "@/lib/supabase/storage";
import { describeAttribution } from "@/lib/attribution";
import { itemHasPublicPage } from "@/lib/admin/public-page";
import { INQUIRY_TYPE_LABEL, inquirySourceLabel } from "@/lib/admin/labels";
import { qualificationState } from "@/lib/admin/qualified-lead";
import { canConnectMetrica, metricaToken } from "@/lib/admin/metrica-store";
import { MetricaAccess } from "./MetricaAccess";
import { QualifiedLead } from "./QualifiedLead";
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

function InquirySource({ source, attribution: entry }: Pick<AdminInquiry, "source" | "attribution">) {
  const form = inquirySourceLabel(source);
  const saved = entry?.ts && Number.isFinite(Date.parse(entry.ts)) ? formatDateTimeMsk(entry.ts) : null;
  const fields = [
    ["Время записи", saved && saved + " МСК"],
    ["Страница входа", entry?.landing],
    ["Домен перехода", entry?.ref],
    ["Источник (utm_source)", entry?.utm_source],
    ["Канал (utm_medium)", entry?.utm_medium],
    ["Кампания (utm_campaign)", entry?.utm_campaign],
    ["Метка объявления (utm_content)", entry?.utm_content],
    ["Ключевая фраза (utm_term)", entry?.utm_term],
  ].filter(([, value]) => value?.trim());
  const yandex = Boolean(entry?.yclid?.trim());
  const google = Boolean(entry?.gclid?.trim());
  const referral = [entry?.ref, entry?.utm_source, entry?.utm_medium, entry?.utm_campaign].some((value) => value?.trim());
  const summary = referral ? describeAttribution(entry) : yandex || google ? "есть метка клика" : "источник неизвестен";
  return (
    <div className="iq-source">
      <p>Форма <strong>{form ?? "не указана"}</strong></p>
      {fields.length > 0 || yandex || google ? (
        <details>
          <summary>Первый переход · <strong>{summary}</strong></summary>
          <dl>
            {fields.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>
            ))}
            <div><dt>Метка Яндекса (yclid)</dt><dd>{yandex ? "есть" : "не сохранена"}</dd></div>
            {google && <div><dt>Метка Google (gclid)</dt><dd>есть</dd></div>}
          </dl>
          <p>Браузер хранит источник первого перехода до 90 дней. Зачёт конверсии проверяйте в Метрике и Директе.</p>
        </details>
      ) : <p>Первый переход не зафиксирован</p>}
    </div>
  );
}

export function InquiryCard({
  q, linkedItemsFailed, owner = false, listHref = "/admin/inquiries", selfHref = "/admin/inquiries?id=" + q.id,
}: { q: AdminInquiry; linkedItemsFailed: boolean; owner?: boolean; listHref?: string; selfHref?: string }) {
  const state = owner && q.source === "cart" && q.type === "reserve" ? qualificationState(q, new Date().getTime()) : null;
  const visit = state && state !== "unverified" && q.attribution?.visit_yclid?.trim() && q.attribution.visit_at;
  const auto = Boolean(state && metricaToken());
  const interest = new URLSearchParams({ add: "1", inquiry: q.id });
  const interestItem = q.item_id ?? (q.linked_items.length === 1 ? q.linked_items[0].id : null);
  if (interestItem) interest.set("item", interestItem);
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
        <InquirySource source={q.source} attribution={q.attribution} />
        {state && (
          <div className="iq-qualification">
            <h3>Подтверждение заявки для Метрики</h3>
            {visit && Number.isFinite(Date.parse(visit)) && (
              <p>Визит с заявкой · метка Яндекса записана {formatDateTimeMsk(visit)} МСК</p>
            )}
            <MetricaAccess auto={auto} canConnect={canConnectMetrica()} />
            <QualifiedLead key={`${q.id}:${q.updated_at}:${state}:${auto}`}
              id={q.id} version={q.updated_at} state={state} auto={auto} />
          </div>
        )}
      </div>
    </article>
  );
}
