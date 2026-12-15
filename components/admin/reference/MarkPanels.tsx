"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markGuide } from "@/lib/reference/guide";
import {
  addMarkClue,
  addMarkImage,
  importCommonsImage,
  addMarkNote,
  deleteMark,
  deleteMarkImage,
  deleteMarkNote,
  publishMark,
  removeMarkClue,
  setMarkStatus,
  updateMarkImage,
} from "@/app/(admin)/admin/marks/actions";
import { createClient } from "@/lib/supabase/client";
import { imageUrl } from "@/lib/supabase/storage";
import { prepareImage, UploadError } from "@/lib/images/prepare";
import { browserCodec } from "@/lib/images/browser-codec";
import { registerUpload, uploadPrepared } from "@/lib/images/upload";
import { COMMONS_LICENSES, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import type { AdminMark, AdminMarkImage } from "@/lib/queries/admin-reference";
import type { ActionState } from "@/app/(admin)/admin/actions";
import { ActionButton, Field, buttonCls, ghostCls, inputCls, invalidProps } from "./form-kit";

// --- Публикация ---------------------------------------------------------------------------

export function MarkPublish({ mark, indexable, reasons }: { mark: AdminMark; indexable: boolean; reasons: string[] }) {
  const published = mark.status === "published";
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-700">
        Статус: <strong>{REFERENCE_STATUSES[mark.status]}</strong>
        {mark.verified_at && <span className="text-stone-500"> · проверено {new Date(mark.verified_at).toLocaleDateString("ru-RU")}</span>}
      </p>
      {published && !indexable && (
        <p className="text-sm text-amber-800">На сайте, но закрыта от поисковиков: {reasons.join("; ")}.</p>
      )}
      {!published && reasons.length > 0 && (
        <p className="text-sm text-stone-500">После публикации будет закрыта от поисковиков: {reasons.join("; ")}.</p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {!published && (
          <ActionButton run={() => publishMark(mark.id)} className={buttonCls}>
            Проверено и опубликовать
          </ActionButton>
        )}
        {mark.status !== "review" && (
          <ActionButton run={() => setMarkStatus(mark.id, "review")}>На проверку</ActionButton>
        )}
        {mark.status !== "draft" && (
          <ActionButton run={() => setMarkStatus(mark.id, "draft")}>В черновик</ActionButton>
        )}
        {published && mark.maker?.reference_status === "published" && mark.maker && (
          <Link href={`/marki/${mark.maker.slug}/${mark.slug}`} target="_blank" prefetch={false} className="text-sm text-stone-500 hover:text-stone-900">
            Открыть на сайте ↗
          </Link>
        )}
        {!published && (
          <ActionButton
            run={() => deleteMark(mark.id)}
            confirmText="Удалить марку вместе с фото, источниками и заметками? Это необратимо."
            className="text-sm text-red-600 hover:text-red-800"
          >
            Удалить марку
          </ActionButton>
        )}
      </div>
      {published && mark.maker?.reference_status !== "published" && (
        <p className="text-sm text-amber-800">Справочник фабрики не опубликован — на сайте марку пока не видно.</p>
      )}
    </div>
  );
}

// --- Датирующие надписи -------------------------------------------------------------------

export function MarkClues({ mark, options }: { mark: AdminMark; options: { id: string; phrase: string }[] }) {
  const free = options.filter((o) => !mark.clues.some((c) => c.id === o.id));
  const [clueId, setClueId] = useState("");
  return (
    <div className="space-y-3">
      {mark.clues.length === 0 ? (
        <p className="text-sm text-stone-500">Надписи не связаны.</p>
      ) : (
        <ul className="divide-y divide-stone-100 text-sm">
          {mark.clues.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 py-2">
              <span>{c.phrase}</span>
              <ActionButton run={() => removeMarkClue(mark.id, c.id)}>Убрать</ActionButton>
            </li>
          ))}
        </ul>
      )}
      {free.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="clue-add">
            Надпись
          </label>
          <select id="clue-add" value={clueId} onChange={(e) => setClueId(e.target.value)} className={`${inputCls} max-w-xs`}>
            <option value="">— надпись —</option>
            {free.map((o) => (
              <option key={o.id} value={o.id}>
                {o.phrase}
              </option>
            ))}
          </select>
          <ActionButton run={async () => (clueId ? addMarkClue(mark.id, clueId) : { error: "Выберите надпись" })}>
            + Связать
          </ActionButton>
        </div>
      )}
    </div>
  );
}

// --- Приватные заметки ----------------------------------------------------------------------

export function MarkNotes({ mark }: { mark: AdminMark }) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [formKey, setFormKey] = useState(0);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <p className="text-xs text-stone-500">Видны только в админке — на сайт не попадают.</p>
      {mark.notes.map((n) => (
        <div key={n.id} className="rounded-md bg-stone-50 p-3 text-sm">
          <p className="whitespace-pre-line">{n.note}</p>
          <div className="mt-2 flex items-center justify-between text-xs text-stone-500">
            <span>{new Date(n.created_at).toLocaleString("ru-RU")}</span>
            <ActionButton run={() => deleteMarkNote(n.id)} confirmText="Удалить заметку?" className="text-xs text-red-600">
              Удалить
            </ActionButton>
          </div>
        </div>
      ))}
      <form
        key={formKey}
        onSubmit={(e) => {
          e.preventDefault();
          const note = String(new FormData(e.currentTarget).get("note") ?? "");
          start(async () => {
            const res = await addMarkNote(mark.id, note);
            setState(res);
            if (res.ok) {
              setFormKey((k) => k + 1);
              router.refresh();
            }
          });
        }}
        noValidate
        className="space-y-2"
      >
        <Field label="Новая заметка" name="note" errors={state.fieldErrors}>
          <textarea name="note" rows={3} className={inputCls} {...invalidProps(state.fieldErrors, "note")} />
        </Field>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className={ghostCls}>
            {pending ? "Сохранение…" : "+ Добавить заметку"}
          </button>
          {state.error && !state.fieldErrors && (
            <span className="text-sm text-red-700" role="alert">
              {state.error}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

// --- Фото марки -----------------------------------------------------------------------------

type Meta = Record<"source" | "alt_ru" | "author" | "license" | "license_url" | "source_page_url", string>;
const metaOf = (fd: FormData): Meta => ({
  source: String(fd.get("source") ?? "own_upload"),
  alt_ru: String(fd.get("alt_ru") ?? ""),
  author: String(fd.get("author") ?? ""),
  license: String(fd.get("license") ?? ""),
  license_url: String(fd.get("license_url") ?? ""),
  source_page_url: String(fd.get("source_page_url") ?? ""),
});

function MetaFields({ image, errors, prefix }: { image?: AdminMarkImage; errors?: Record<string, string>; prefix: string }) {
  const [source, setSource] = useState(image?.source ?? "own_upload");
  const guide = image && markGuide(image.storage_path);
  const id = (n: string) => `${prefix}-${n}`;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Источник изображения" name="source" errors={errors}>
        <select
          id={id("source")}
          name="source"
          value={source}
          onChange={(e) => setSource(e.target.value as AdminMarkImage["source"])}
          className={inputCls}
        >
          <option value="own_upload">{guide ? `${guide.label} · RELIQUA` : "Своё фото (с предмета галереи)"}</option>
          <option value="commons">Wikimedia Commons</option>
          <option value="museum">Музейная коллекция</option>
          <option value="book">Рисунок из старой книги (общественное достояние)</option>
        </select>
      </Field>
      <Field label="Описание изображения (alt)" name="alt_ru" errors={errors}>
        <input name="alt_ru" defaultValue={image?.alt_ru ?? ""} className={inputCls} {...invalidProps(errors, "alt_ru")} />
      </Field>
      {source === "own_upload" && guide && (
        <>
          <input type="hidden" name="author" value={image?.source === "own_upload" ? image.author ?? "" : ""} />
          <Field label="Источник для сверки" name="source_page_url" errors={errors}>
            <input name="source_page_url" defaultValue={image?.source === "own_upload" ? image.source_page_url ?? "" : ""} className={inputCls} {...invalidProps(errors, "source_page_url")} />
          </Field>
        </>
      )}
      {source !== "own_upload" && (
        <>
          <Field label={source === "book" ? "Автор, книга, год, страница" : source === "museum" ? "Музей и авторство снимка" : "Автор"} name="author" errors={errors}>
            <input name="author" defaultValue={image?.author ?? ""} className={inputCls} {...invalidProps(errors, "author")} />
          </Field>
          <Field label="Лицензия" name="license" errors={errors}>
            <select name="license" defaultValue={image?.license ?? ""} className={inputCls} {...invalidProps(errors, "license")}>
              <option value="">—</option>
              {COMMONS_LICENSES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label={source === "book" ? "Ссылка на скан книги" : source === "museum" ? "Страница экспоната" : "Страница файла на Commons"} name="source_page_url" errors={errors}>
            <input
              name="source_page_url"
              defaultValue={image?.source_page_url ?? ""}
              placeholder={source === "book" ? "https://archive.org/details/…/page/…" : source === "museum" ? "https://…" : "https://commons.wikimedia.org/wiki/File:…"}
              className={inputCls}
              {...invalidProps(errors, "source_page_url")}
            />
          </Field>
          <Field label="Ссылка на текст лицензии" name="license_url" errors={errors}>
            <input name="license_url" defaultValue={image?.license_url ?? ""} className={inputCls} {...invalidProps(errors, "license_url")} />
          </Field>
        </>
      )}
    </div>
  );
}

function ImageRow({ image }: { image: AdminMarkImage }) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  return (
    <li className="grid gap-4 py-4 sm:grid-cols-[160px_1fr]">
      <div className="relative aspect-square w-40 overflow-hidden rounded-md border border-stone-200 bg-surface">
        {/* Фото марки не обрезаем (CLAUDE.md §2.3). */}
        <Image src={imageUrl(image.storage_path, { width: 320 })} alt={image.alt_ru ?? ""} fill sizes="160px" className="object-contain" />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const meta = metaOf(new FormData(e.currentTarget));
          start(async () => {
            const res = await updateMarkImage(image.id, meta);
            setState(res);
            if (res.ok) router.refresh();
          });
        }}
        noValidate
        className="space-y-3"
      >
        <MetaFields image={image} errors={state.fieldErrors} prefix={image.id} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={ghostCls}>
            {pending ? "Сохранение…" : "Сохранить подпись"}
          </button>
          <ActionButton run={() => deleteMarkImage(image.id)} confirmText="Удалить фото? Файл будет удалён." className="text-sm text-red-600">
            Удалить
          </ActionButton>
          {state.ok && !pending && <span className="text-sm text-green-700" role="status">Сохранено</span>}
          {state.error && <span className="text-sm text-red-700" role="alert">{state.error}</span>}
        </div>
      </form>
    </li>
  );
}

export function MarkImages({ mark }: { mark: AdminMark }) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setState({ error: "Выберите файл", fieldErrors: { file: "Выберите файл" } });
      return;
    }
    setBusy(true);
    setState({});
    try {
      const img = await prepareImage(file, browserCodec);
      const supabase = createClient();
      const path = await uploadPrepared(supabase, `marks/${mark.id}`, img);
      // Действие не приняло фото (атрибуция, путь) — registerUpload удаляет загруженный файл.
      const res = await registerUpload(supabase, path, (p) =>
        addMarkImage(mark.id, p, metaOf(fd), { width: img.width, height: img.height }),
      );
      setState(res);
      if (res.ok) {
        setFormKey((k) => k + 1);
        router.refresh();
      }
    } catch (err) {
      setState({ error: err instanceof UploadError ? err.message : "Не удалось загрузить фото" });
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      {mark.images.length === 0 ? (
        <p className="text-sm text-stone-500">Фото нет. Фото клейм с предметов галереи появятся сами — отметьте «фото клейма» у фото предмета.</p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {mark.images.map((i) => (
            <ImageRow key={i.id} image={i} />
          ))}
        </ul>
      )}
      <CommonsImport markId={mark.id} />
      <form key={formKey} onSubmit={onSubmit} noValidate className="space-y-3 rounded-md border border-dashed border-stone-300 p-3">
        <Field label="Новое фото" name="file" errors={state.fieldErrors}>
          <input type="file" name="file" accept="image/*" className="text-sm" {...invalidProps(state.fieldErrors, "file")} />
        </Field>
        <MetaFields errors={state.fieldErrors} prefix="new" />
        <div className="flex items-center gap-3">
          <button type="submit" disabled={busy} className={ghostCls}>
            {busy ? "Загрузка…" : "+ Загрузить фото"}
          </button>
          {state.error && <span className="text-sm text-red-700" role="alert">{state.error}</span>}
        </div>
      </form>
    </div>
  );
}

/** Фото с Commons по ссылке: автор, лицензия и размеры — со страницы файла, файл скачивает сервер. */
function CommonsImport({ markId }: { markId: string }) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  const [formKey, setFormKey] = useState(0);
  return (
    <form
      key={formKey}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const input = { url: String(fd.get("commons_url") ?? ""), alt_ru: String(fd.get("alt_ru") ?? "") };
        start(async () => {
          const res = await importCommonsImage(markId, input);
          setState(res);
          if (res.ok) {
            setFormKey((k) => k + 1);
            router.refresh();
          }
        });
      }}
      noValidate
      className="space-y-3 rounded-md border border-dashed border-stone-300 p-3"
    >
      <p className="text-sm text-stone-600">
        Фото с Wikimedia Commons: вставьте ссылку на страницу файла — автор, лицензия и размеры подставятся сами.
        Подходят только PD, CC0, CC BY и CC BY-SA; на снимке должна быть видна именно эта марка.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Ссылка на файл Commons" name="commons_url" errors={state.fieldErrors}>
          <input
            id="commons-url"
            name="commons_url"
            placeholder="https://commons.wikimedia.org/wiki/File:…"
            className={inputCls}
            {...invalidProps(state.fieldErrors, "commons_url")}
          />
        </Field>
        <Field label="Описание фото (alt)" name="alt_ru" errors={state.fieldErrors}>
          <input id="commons-alt" name="alt_ru" className={inputCls} {...invalidProps(state.fieldErrors, "alt_ru")} />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={ghostCls}>
          {pending ? "Импорт…" : "+ Импортировать с Commons"}
        </button>
        {state.ok && !pending && <span className="text-sm text-green-700" role="status">Фото добавлено</span>}
        {state.error && <span className="text-sm text-red-700" role="alert">{state.error}</span>}
      </div>
    </form>
  );
}
