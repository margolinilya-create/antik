import { AdminRecordTable } from "@/components/admin/AdminRecordTable";
import type { Metadata } from "next";
import { formatDateMsk } from "@/lib/format";
import { redirect } from "next/navigation";
import { adminPageGuard } from "@/lib/supabase/auth";
import { describeAttribution } from "@/lib/attribution";
import { listSubscribers, SUBSCRIBERS_PAGE_SIZE } from "@/lib/queries/admin-subscribers";
import { countPages, pageHref, parsePage } from "@/lib/pagination";
import { Pagination } from "@/components/ui/Pagination";
import { DeleteSubscriberButton } from "@/components/admin/DeleteSubscriberButton";

export const metadata: Metadata = { title: "Подписчики" };

export const dynamic = "force-dynamic";

export default async function SubscribersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  const admin = await adminPageGuard();
  if (!admin) return null;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const page = parsePage(sp.page);
  const { rows, total } = await listSubscribers({ q, page });
  if (rows.length === 0 && page > 1) redirect(pageHref("/admin/subscribers", { q }, 1));
  const isOwner = admin?.role === "owner";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Подписчики <span className="ml-1 text-sm font-normal text-stone-600">{total}</span>
        </h1>
        {isOwner && (
          <a
            href="/admin/subscribers/export"
            download
            className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-600 hover:border-stone-400"
          >
            Выгрузить CSV
          </a>
        )}
      </div>
      <p className="text-sm text-stone-600">
        Подписка на новинки. Если человек просит отписать его, удалите адрес — это отзыв согласия
        (152-ФЗ), восстановить его нельзя.
      </p>
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Поиск по email…"
          aria-label="Поиск по email"
          className="w-64 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-stone-500"
        />
        <button type="submit" className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-600 hover:border-stone-400">
          Найти
        </button>
      </form>
      <AdminRecordTable
        label="Подписчики"
        rows={rows}
        rowAttributes={(s) => ({ "data-subscriber": s.id })}
        empty={q ? `Нет адресов по запросу «${q}».` : "Подписчиков пока нет."}
        actions={isOwner ? (s) => <DeleteSubscriberButton id={s.id} email={s.email} /> : undefined}
        columns={[
          { title: "Email", render: (s) => s.email },
          { title: "Форма", render: (s) => s.source ?? "—" },
          { title: "Источник визита", render: (s) => describeAttribution(s.attribution) ?? "—" },
          { title: "Дата", render: (s) => formatDateMsk(s.created_at) },
        ]}
      />
      <Pagination tone="admin" basePath="/admin/subscribers" params={{ q }} page={page} totalPages={countPages(total, SUBSCRIBERS_PAGE_SIZE)} />
    </div>
  );
}
