"use client";

import { formatDateMsk } from "@/lib/format";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveJournalPost } from "@/app/(admin)/admin/journal/actions";
import { RichText } from "@/components/content/RichText";
import type { AdminJournalEdit } from "@/lib/queries/admin-journal";
import { SAVED_NO_ROW, SAVED_ROW_TIMEOUT_MS } from "@/components/admin/saved-row";

const input =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500";
const lbl = "mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600";

export function JournalForm({ post }: { post?: AdminJournalEdit }) {
  const router = useRouter();
  const [body, setBody] = useState(post?.body_ru ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  // Удачное сохранение всегда показывает сохранённую строку (п. 13), даже если её поля совпали с
  // прежними (очищенный адрес — в БД остался старый; регистр и пробелы). updated_at на момент
  // сохранения — `savedFrom`; пришла строка новее — счётчик сохранений в ключе формы растёт, и
  // форма монтируется заново из неё. До прихода строки форма закрыта для ввода: набранное между
  // «Сохранено» и перемонтированием пропало бы.
  const version = post?.updated_at ?? null;
  const [savedFrom, setSavedFrom] = useState<string | null>(null);
  const [saves, setSaves] = useState(0);
  if (savedFrom !== null && savedFrom !== version) {
    setSavedFrom(null);
    setSaves((n) => n + 1);
    setBody(post?.body_ru ?? "");
  }
  const awaitingRow = savedFrom !== null;
  const busy = pending || awaitingRow;
  /** Строка не пришла за SAVED_ROW_TIMEOUT_MS: форма открыта, перемонтажа позже не будет. */
  const [noRow, setNoRow] = useState(false);
  const focusSaved = useRef(false);
  const statusRef = useRef<HTMLSpanElement>(null);
  const showSaved = saved && !awaitingRow;

  useEffect(() => {
    if (!awaitingRow) return;
    const t = setTimeout(() => {
      setSavedFrom(null);
      setNoRow(true);
    }, SAVED_ROW_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [awaitingRow]);

  // После удачного сохранения фокус — на «Сохранено» (поле, где он был, перемонтировано).
  useEffect(() => {
    if (focusSaved.current && showSaved) {
      statusRef.current?.focus();
      focusSaved.current = false;
    }
  }, [showSaved, saves]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const from = version;
    setError(null);
    setSaved(false);
    setNoRow(false);
    start(async () => {
      // Новая статья: action делает redirect в редактор — сюда возвращаемся только с ошибкой.
      const res = await saveJournalPost({}, fd);
      if (res.error) setError(res.error);
      else {
        setSaved(true);
        focusSaved.current = true;
        if (from !== null) setSavedFrom(from);
        router.refresh();
      }
    });
  }

  // Ключ — поля, которые правит форма, и счётчик сохранений, а не updated_at: смена обложки тоже
  // меняет updated_at, и форма потеряла бы несохранённый ввод. После ошибки введённое остаётся
  // (onSubmit форму не сбрасывает).
  const formKey = post
    ? JSON.stringify([
        post.title_ru,
        post.slug,
        post.excerpt_ru,
        post.seo_title,
        post.seo_description,
        post.is_featured,
        Boolean(post.published_at),
        saves,
      ])
    : "new";

  return (
    <form key={formKey} onSubmit={onSubmit}>
      {post && <input type="hidden" name="id" value={post.id} />}
      <fieldset data-form-body disabled={busy} className="min-w-0 space-y-5">
        <p className="text-sm text-stone-600">
          {post?.published_at
            ? `На сайте с ${formatDateMsk(post.published_at)}`
            : "Черновик — на сайте не виден"}
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className={lbl}>Заголовок</span>
            <input name="title_ru" required defaultValue={post?.title_ru ?? ""} className={input} />
          </label>
          <label className="block">
            <span className={lbl}>Адрес (slug)</span>
            <input name="slug" defaultValue={post?.slug ?? ""} placeholder="пусто — из заголовка" className={input} />
          </label>
          <div className="flex flex-col justify-end gap-2 text-sm text-stone-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="publish" defaultChecked={Boolean(post?.published_at)} />
              Опубликовать на сайте
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_featured" defaultChecked={post?.is_featured ?? false} />
              В «Топе журнала» на главной
            </label>
          </div>
          <label className="block sm:col-span-2">
            <span className={lbl}>Анонс</span>
            <textarea name="excerpt_ru" rows={2} defaultValue={post?.excerpt_ru ?? ""} className={input} />
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <label className="block">
            <span className={lbl}>Текст</span>
            <textarea
              name="body_ru"
              rows={22}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={`${input} font-mono`}
            />
            <span className="mt-1 block text-xs text-stone-600">
              «## Заголовок», «- пункт», «1. пункт», «**жирный**», «*курсив*», «[текст](https://…)», «&gt; цитата».
            </span>
          </label>
          <div>
            <span className={lbl}>Превью — как на сайте</span>
            <div data-journal-preview className="min-h-40 rounded-md border border-stone-200 bg-bg p-5">
              {body.trim() ? <RichText text={body} /> : <p className="text-sm text-stone-600">Пусто</p>}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={lbl}>SEO title</span>
            <input name="seo_title" defaultValue={post?.seo_title ?? ""} className={input} />
          </label>
          <label className="block">
            <span className={lbl}>SEO description</span>
            <textarea name="seo_description" rows={2} defaultValue={post?.seo_description ?? ""} className={input} />
          </label>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-stone-900 px-5 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
          >
            {busy ? "Сохранение…" : "Сохранить"}
          </button>
          {showSaved && (
            <span ref={statusRef} tabIndex={-1} className="text-sm text-green-700 outline-none" role="status">
              {noRow ? SAVED_NO_ROW : "Сохранено"}
            </span>
          )}
          {error && <span className="text-sm text-red-700" role="alert">{error}</span>}
        </div>
      </fieldset>
    </form>
  );
}
