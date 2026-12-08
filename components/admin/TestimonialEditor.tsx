"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateTestimonial, deleteTestimonial } from "@/app/(admin)/admin/actions";
import type { AdminTestimonial } from "@/lib/queries/admin";

const input =
  "w-full rounded-md border border-stone-300 px-2 py-1 text-sm outline-none focus:border-stone-500";
const lbl = "block text-[11px] uppercase tracking-wide text-stone-600";

function Row({ row }: { row: AdminTestimonial }) {
  const router = useRouter();
  const [name, setName] = useState(row.author_name);
  const [role, setRole] = useState(row.author_role ?? "");
  const [text, setText] = useState(row.text_ru);
  const [rating, setRating] = useState(String(row.rating));
  const [source, setSource] = useState(row.source ?? "");
  const [sourceUrl, setSourceUrl] = useState(row.source_url ?? "");
  const [verified, setVerified] = useState(row.is_verified);
  const [published, setPublished] = useState(row.is_published);
  const [sort, setSort] = useState(String(row.sort_order ?? 0));
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    setErr(null);
    setSaved(false);
    start(async () => {
      const res = await updateTestimonial(row.id, {
        author_name: name,
        author_role: role,
        text_ru: text,
        rating: Number(rating),
        source,
        source_url: sourceUrl,
        is_verified: verified,
        is_published: published,
        sort_order: Number(sort) || 0,
      });
      if (res.error) setErr(res.error);
      else {
        setSaved(true);
        router.refresh();
      }
    });
  }

  function remove() {
    if (!confirm(`Удалить отзыв «${row.author_name}»?`)) return;
    setErr(null);
    start(async () => {
      const res = await deleteTestimonial(row.id);
      if (res.error) setErr(res.error);
      else router.refresh();
    });
  }

  return (
    <li className="rounded-md border border-stone-200 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="space-y-0.5">
          <span className={lbl}>Имя</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </label>
        <label className="space-y-0.5">
          <span className={lbl}>Роль / город</span>
          <input value={role} onChange={(e) => setRole(e.target.value)} className={input} />
        </label>
        <label className="space-y-0.5 sm:col-span-2">
          <span className={lbl}>Текст отзыва</span>
          <textarea
            value={text}
            rows={3}
            onChange={(e) => setText(e.target.value)}
            className={input}
          />
        </label>
        <label className="space-y-0.5">
          <span className={lbl}>Оценка</span>
          <select value={rating} onChange={(e) => setRating(e.target.value)} className={input}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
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
        <label className="space-y-0.5">
          <span className={lbl}>Источник</span>
          <input value={source} onChange={(e) => setSource(e.target.value)} className={input} />
        </label>
        <label className="space-y-0.5">
          <span className={lbl}>Ссылка на источник (https://)</span>
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            className={input}
          />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
          />{" "}
          Проверен
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />{" "}
          Опубликован
        </label>
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-md bg-stone-900 px-3 py-1 text-xs text-white hover:bg-stone-700 disabled:opacity-50"
        >
          {pending ? "…" : "Сохранить"}
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          className="rounded-md px-2 py-1 text-xs text-red-700 hover:text-red-800 disabled:opacity-50"
        >
          Удалить
        </button>
        {err && (
          <span role="alert" className="text-xs text-red-700">
            {err}
          </span>
        )}
        {saved && !err && <span className="text-xs text-green-700">Сохранено</span>}
      </div>
    </li>
  );
}

export function TestimonialEditor({ rows }: { rows: AdminTestimonial[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-stone-600">Отзывов пока нет.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <Row key={r.id} row={r} />
      ))}
    </ul>
  );
}
