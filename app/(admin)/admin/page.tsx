import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle, Plus, Search } from "lucide-react";
import { ItemThumbnail } from "@/components/admin/ItemThumbnail";
import { getDashboardCounts, listAdminItems } from "@/lib/queries/admin";
import { getAdminTasks, getOpenInquiries } from "@/lib/queries/admin-overview";
import { INQUIRY_STATUS_LABEL, INQUIRY_TYPE_LABEL } from "@/lib/admin/labels";
import { editItemPath } from "@/lib/admin/catalog";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: { absolute: "Обзор — админка RELIQUA" } };
export const dynamic = "force-dynamic";
const tasks = [
  ["Связаться с интересантами", "/admin/interests?view=due"],
  ["Предметы без фото", "/admin/items?task=photo"],
  ["Не указаны размеры", "/admin/items?task=size"],
  ["Марки без отдельного фото", "/admin/marks?photo=missing"],
  ["Непроверенные отзывы", "/admin/testimonials?filter=unverified"],
];
const msk = { timeZone: "Europe/Moscow" };
const day = new Intl.DateTimeFormat("ru-RU", msk);
const shortDate = new Intl.DateTimeFormat("ru-RU", { ...msk, month: "short", day: "numeric" });
const time = new Intl.DateTimeFormat("ru-RU", { ...msk, hour: "2-digit", minute: "2-digit" });

export default async function AdminDashboard() {
  if (!(await adminPageGuard())) return null;
  const [{ byStatus, newInquiries }, counts, recent, { rows: items }] = await Promise.all([
    getDashboardCounts(), getAdminTasks(), getOpenInquiries(), listAdminItems({ limit: 6 }),
  ]);
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const now = new Date();
  const metrics = [
    ["Новые заявки", newInquiries, "/admin/inquiries?status=new"],
    ["В наличии", byStatus.in_stock, "/admin/items?status=in_stock"],
    ["В резерве", byStatus.reserved, "/admin/items?status=reserved"],
    ["Черновики", byStatus.draft, "/admin/items?status=draft"],
  ] as const;

  return (
    <div className="admin-overview">
      <div className="admin-heading">
        <h1>Обзор</h1>
        <span className="admin-date">{now.toLocaleDateString("ru-RU", { ...msk, weekday: "long", day: "numeric", month: "long" })}</span>
        <Link href="/admin/items/new" className="admin-primary"><Plus size={17} />Добавить предмет</Link>
      </div>
      <div className="admin-metrics">
        {metrics.map(([label, count, href]) => (
          <Link href={href} key={href}>{label}<strong>{count ?? 0}</strong></Link>
        ))}
      </div>
      <div className="admin-overview-columns">
        <section>
          <div className="admin-section-heading">
            <h2>Открытые заявки</h2>
            <Link href="/admin/inquiries">Все<span> заявки</span><ArrowRight /></Link>
          </div>
          {recent.map((r) => {
            const created = new Date(r.created_at);
            return (
              <Link className="admin-recent" href={`/admin/inquiries?id=${r.id}`} key={r.id} prefetch={false}>
                {r.image ? <ItemThumbnail file={r.image} sizes="54px" /> : (
                  <span className="admin-thumb inquiry-symbol" aria-hidden="true">
                    {r.type === "sourcing" ? <Search size={21} /> : <MessageCircle size={21} />}
                  </span>
                )}
                <span className="admin-recent-name">
                  <strong>{r.customer_name}</strong>
                  <small><span className="inquiry-number">№ {r.inquiry_no}</span> · {INQUIRY_TYPE_LABEL[r.type]}</small>
                </span>
                <span className="admin-state" data-state={r.status}>{INQUIRY_STATUS_LABEL[r.status]}</span>
                <time dateTime={r.created_at}>{day.format(created) === day.format(now) ? time.format(created) : shortDate.format(created)}</time>
              </Link>
            );
          })}
          {!recent.length && <p className="admin-empty">Все заявки разобраны.</p>}
        </section>
        <section>
          <div className="admin-section-heading"><h2>Требуют внимания</h2></div>
          {tasks.map(([label, href], i) => (
            <Link key={href} className="admin-task" href={href} prefetch={false}>{label}<strong>{counts[i]}</strong></Link>
          ))}
        </section>
      </div>
      <section id="recent-items">
        <div className="admin-section-heading">
          <h2>Последние изменения</h2>
          <Link href="/admin/items">Все<span> предметы</span><ArrowRight /></Link>
        </div>
        <div className="admin-shelf">
          {items.map((it) => (
            <Link key={it.id} id={`item-${it.id}`} href={editItemPath(it.id, "/admin")} prefetch={false}>
              <ItemThumbnail file={it.image} sizes="144px" />
              <strong>{it.title_ru}</strong>
              <small>{it.makerName}</small>
            </Link>
          ))}
        </div>
        {!items.length && <p className="admin-empty">Добавьте первый предмет, чтобы начать коллекцию.</p>}
        <div className="admin-totals">
          <Link href="/admin/items">Всего {total}</Link>
          <Link href="/admin/items?status=sold">Продано {byStatus.sold ?? 0}</Link>
          <Link href="/admin/items?status=archived">Архив {byStatus.archived ?? 0}</Link>
        </div>
      </section>
    </div>
  );
}
