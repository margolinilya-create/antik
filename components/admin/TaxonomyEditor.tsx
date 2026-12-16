"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  updateTaxonomyTerm,
  deleteTaxonomyTerm,
} from "@/app/(admin)/admin/actions";
import type { TaxonomyFullRow, TaxonomyTable } from "@/lib/queries/admin";
import type { ActionState } from "@/app/(admin)/admin/actions";

const input =
  "w-full rounded-md border border-stone-300 px-2 py-1 text-sm outline-none focus:border-stone-500";
const lbl = "block text-[11px] uppercase tracking-wide text-stone-600";

function TermRow({
  table,
  row,
  hasSeo,
  hasBody,
  open,
  setOpen,
}: {
  table: TaxonomyTable;
  row: TaxonomyFullRow;
  hasSeo: boolean;
  hasBody: boolean;
  /** Раскрыта ли запись — состояние над ключом строки: перемонтаж после сохранения его не сбрасывает. */
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const router = useRouter();
  const [edited, setEdited] = useState(false);
  const [name, setName] = useState(row.name_ru);
  const [slug, setSlug] = useState(row.slug);
  const [sort, setSort] = useState(String(row.sort_order ?? 0));
  const [seoTitle, setSeoTitle] = useState(row.seo_title ?? "");
  const [seoDesc, setSeoDesc] = useState(row.seo_description ?? "");
  const [intro, setIntro] = useState(row.intro_ru ?? "");
  const [body, setBody] = useState(row.body_ru ?? "");
  const [nameEn, setNameEn] = useState(row.name_en ?? "");
  const [country, setCountry] = useState(row.country ?? "");
  const [founded, setFounded] = useState(row.founded ?? "");
  const [tagline, setTagline] = useState(row.tagline_ru ?? "");
  const [bio, setBio] = useState(row.bio_ru ?? "");
  const [featured, setFeatured] = useState(row.is_featured);
  const [visible, setVisible] = useState(row.is_visible === true);
  const [err, setErr] = useState<Pick<ActionState, "error" | "links"> | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setErr(null);
    start(async () => {
      const res = await updateTaxonomyTerm(table, row.id, {
        name_ru: name,
        slug,
        sort_order: Number(sort) || 0,
        ...(hasSeo
          ? { seo_title: seoTitle, seo_description: seoDesc, intro_ru: intro }
          : {}),
        ...(hasBody ? { body_ru: body } : {}),
        ...(table === "categories" ? { is_visible: visible } : {}),
        ...(table === "makers"
          ? {
              maker: {
                name_en: nameEn,
                country,
                founded,
                tagline_ru: tagline,
                bio_ru: bio,
                is_featured: featured,
              },
            }
          : {}),
      });
      if (res.error) setErr(res);
      else {
        setEdited(false);
        setOpen(false);
        router.refresh();
      }
    });
  }

  function remove() {
    if (!confirm(`Удалить «${row.name_ru}»?`)) return;
    setErr(null);
    start(async () => {
      const res = await deleteTaxonomyTerm(table, row.id);
      if (res.error) setErr(res);
      else router.refresh();
    });
  }

  return (
    <li data-term={`${table}:${row.slug}`} className="rounded-md border border-stone-200 p-2">
      {/* Пока идёт сохранение или удаление, запись закрыта для действий: иначе раскрытая во время
          сохранения панель захлопывалась бы под рукой, когда приходит ответ (C-11, фикс 1). */}
      <fieldset disabled={pending} className="min-w-0" onChange={() => setEdited(true)}>
        <div className="admin-term-heading">
          <input
            value={name}
            aria-label={`Название: ${row.name_ru}`}
            onChange={(e) => setName(e.target.value)}
            className={input}
          />
          {table === "makers" && (
            <Link
              href={`/admin/factories/${row.id}`}
              className="shrink-0 rounded px-1.5 text-sm hover:underline"
            >
              Справочник →
            </Link>
          )}
          {/* Значки «⋯» и «✕» — с именем для чтения с экрана и голосового управления (C-08). */}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            title="Подробнее"
            aria-label={`Подробнее: ${row.name_ru}`}
            aria-expanded={open}
            className="inline-flex min-h-6 min-w-6 shrink-0 items-center justify-center rounded px-1.5 text-stone-600 hover:text-stone-900"
          >
            <span aria-hidden>{open ? "−" : "⋯"}</span>
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            title="Удалить"
            aria-label={`Удалить «${row.name_ru}»`}
            className="inline-flex min-h-6 min-w-6 shrink-0 items-center justify-center rounded px-1.5 text-red-700 hover:text-red-900 disabled:opacity-50"
          >
            <span aria-hidden>✕</span>
          </button>
        </div>

        {open && (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {table === "categories" && (
              // Новый раздел создаётся скрытым (C-11): владелец включает его, когда раздел готов.
              <label className="flex items-center gap-2 text-sm text-stone-700 sm:col-span-2">
                <input
                  type="checkbox"
                  name="is_visible"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                />
                Показывать на витрине (главная, разделы коллекции, подвал)
              </label>
            )}
            <label className="space-y-0.5">
              <span className={lbl}>slug (ЧПУ)</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
            </label>
            <label className="space-y-0.5">
              <span className={lbl}>Порядок</span>
              <input
                type="number"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className={input}
              />
            </label>
            {hasSeo && (
              <>
                <label className="space-y-0.5 sm:col-span-2">
                  <span className={lbl}>SEO title</span>
                  <input
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    className={input}
                  />
                </label>
                <label className="space-y-0.5 sm:col-span-2">
                  <span className={lbl}>SEO description</span>
                  <textarea
                    value={seoDesc}
                    rows={2}
                    onChange={(e) => setSeoDesc(e.target.value)}
                    className={input}
                  />
                </label>
                <label className="space-y-0.5 sm:col-span-2">
                  <span className={lbl}>Вводный текст (на странице)</span>
                  <textarea
                    value={intro}
                    rows={3}
                    onChange={(e) => setIntro(e.target.value)}
                    className={input}
                  />
                </label>
              </>
            )}
            {hasBody && (
              <label className="space-y-0.5 sm:col-span-2">
                <span className={lbl}>
                  Развёрнутый текст («## Заголовок» — секции)
                </span>
                <textarea
                  value={body}
                  rows={6}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={"## Исторический контекст\nАбзац…\n\n## Характерные черты\nАбзац…"}
                  className={input}
                />
              </label>
            )}
            {table === "makers" && (
              <>
                <label className="space-y-0.5">
                  <span className={lbl}>Имя латиницей</span>
                  <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={input} />
                </label>
                <label className="space-y-0.5">
                  <span className={lbl}>Страна</span>
                  <input value={country} onChange={(e) => setCountry(e.target.value)} className={input} />
                </label>
                <label className="space-y-0.5">
                  <span className={lbl}>Основан</span>
                  <input
                    value={founded}
                    onChange={(e) => setFounded(e.target.value)}
                    placeholder="год или «1740-е»"
                    className={input}
                  />
                </label>
                <label className="flex items-center gap-2 self-end text-sm text-stone-600">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                  В топе — выше в блоке мастеров на главной
                </label>
                <label className="space-y-0.5 sm:col-span-2">
                  <span className={lbl}>Девиз</span>
                  <input value={tagline} onChange={(e) => setTagline(e.target.value)} className={input} />
                </label>
                <label className="space-y-0.5 sm:col-span-2">
                  <span className={lbl}>Биография</span>
                  <textarea value={bio} rows={6} onChange={(e) => setBio(e.target.value)} className={input} />
                  <span className="block text-[11px] text-stone-600">
                    Без биографии мастер не показывается в «Брендах» и в блоке мастеров на главной.
                  </span>
                </label>
              </>
            )}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-3" hidden={!open && !edited && !err && !pending}>
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="rounded-md bg-stone-900 px-3 py-1 text-xs text-white hover:bg-stone-700 disabled:opacity-50"
          >
            {pending ? "…" : "Сохранить"}
          </button>
          {err && (
            <span role="alert" className="text-xs text-red-700">
              {err.error}
              {/* Отказ удаления называет предметы, которые используют запись (C-12). */}
              {err.links && err.links.length > 0 && (
                <>
                  {" "}
                  {err.links.map((l, i) => (
                    <span key={l.href}>
                      {i > 0 && ", "}
                      <Link href={l.href} className="underline underline-offset-2 hover:text-red-900">
                        {l.label}
                      </Link>
                    </span>
                  ))}
                </>
              )}
            </span>
          )}
        </div>
      </fieldset>
    </li>
  );
}

export function TaxonomyEditor({
  table,
  rows,
  hasSeo,
  hasBody = false,
}: {
  table: TaxonomyTable;
  rows: TaxonomyFullRow[];
  hasSeo: boolean;
  hasBody?: boolean;
}) {
  // Раскрытые записи — по id, над ключом строки (ключ — вся строка из БД, она монтируется заново
  // после сохранения).
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const setOpen = (id: string, open: boolean) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  if (rows.length === 0) {
    return <p className="text-sm text-stone-600">пусто</p>;
  }
  return (
    <ul className="space-y-2">
      {/* Ключ — вся строка из БД: после сохранения строка монтируется заново и показывает
          сохранённое (адрес после нормализации «Ваза Мейсен» → vaza-meisen), а несохранённый
          ввод в других строках и ввод после ошибки остаются на месте. */}
      {rows.map((r) => (
        <TermRow
          key={JSON.stringify(r)}
          table={table}
          row={r}
          hasSeo={hasSeo}
          hasBody={hasBody}
          open={openIds.has(r.id)}
          setOpen={(o) => setOpen(r.id, o)}
        />
      ))}
    </ul>
  );
}
