"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ChevronDown, Expand, ImagePlus, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { prepareImage, UploadError } from "@/lib/images/prepare";
import { browserCodec } from "@/lib/images/browser-codec";
import { registerUpload, uploadPrepared } from "@/lib/images/upload";
import { imageUrl } from "@/lib/supabase/storage";
import {
  addItemImage, deleteItemImage, setPrimaryImage, updateItemImageAlt, moveItemImage, type ActionState,
} from "@/app/(admin)/admin/actions";
import { updateItemImageShowsMark } from "@/app/(admin)/admin/items/marks-actions";

interface ExistingImage {
  id: string;
  storage_path: string;
  alt_ru: string | null;
  width: number | null;
  height: number | null;
  is_primary: boolean;
  shows_mark?: boolean;
}

const NETWORK_ERROR = "Нет ответа от сервера. Проверьте соединение и повторите попытку.";

function AltField({ id, alt, n, onChange }: {
  id: string;
  alt: string | null;
  n: number;
  onChange: (id: string, dirty: boolean) => void;
}) {
  // Серверная строка может прийти и с сохранением другого снимка. Набранный
  // текст связан со значением при первом вводе, чистое поле следует за props.
  const [remote, setRemote] = useState({ source: alt, text: alt, saved: false });
  const [draft, setDraft] = useState<{ text: string; expected: string | null } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (remote.source !== alt) {
    setRemote({ source: alt, text: alt, saved: remote.saved && remote.text === alt });
  }
  const conflict = draft !== null && draft.expected !== remote.text;
  const error = conflict ? "Описание фото изменилось. Сравните варианты." : failure;
  const saved = !draft && remote.saved;
  const errorId = `alt-error-${id}`;

  function reset() {
    setDraft(null);
    setFailure(null);
    onChange(id, false);
  }

  function save(expected: string | null) {
    if (!draft || pending) return;
    const value = draft.text;
    if (value.trim() === (expected ?? "").trim()) {
      reset();
      return;
    }
    start(async () => {
      try {
        const res = await updateItemImageAlt(id, value, expected);
        if (res.ok) {
          setRemote({ source: alt, text: value.trim() || null, saved: true });
          reset();
        } else if (res.currentAlt !== undefined) {
          setRemote({ source: alt, text: res.currentAlt, saved: false });
        } else setFailure(res.error ?? NETWORK_ERROR);
      } catch {
        setFailure(NETWORK_ERROR);
      }
    });
  }

  return (
    <div className="editor-alt">
      <label htmlFor={`alt-${id}`}>Описание фото {n} (alt)</label>
      <input
        id={`alt-${id}`}
        value={draft?.text ?? remote.text ?? ""}
        disabled={pending}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => {
          const text = e.target.value;
          if (text === (remote.text ?? "")) reset();
          else {
            setDraft({ text, expected: draft ? draft.expected : remote.text });
            onChange(id, true);
            setFailure(null);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        onBlur={() => {
          if (draft && !conflict) save(draft.expected);
        }}
        placeholder="alt-текст"
        className={`editor-input ${error ? "border-red-700" : saved ? "border-green-400" : ""}`}
      />
      {error && <p id={errorId} role="alert" className="text-[11px] text-red-700">{error}</p>}
      {conflict && (
        <fieldset disabled={pending}>
          <p className="editor-note">Сейчас в базе — {remote.text ? `«${remote.text}»` : "без описания"}.</p>
          <div className="flex flex-wrap gap-x-4">
            <button type="button" className="editor-link" onClick={reset}>Принять сохранённое</button>
            <button type="button" className="editor-link" onClick={() => save(remote.text)}>Сохранить мой текст</button>
          </div>
          {failure && <p role="alert" className="editor-error">{failure}</p>}
        </fieldset>
      )}
      {pending ? <p className="editor-note">Сохранение описания…</p> :
        saved && <p className="editor-note">Описание сохранено</p>}
    </div>
  );
}

type FailedUpload = { file: File; error: string };

export function ImageUploader({ itemId, images, onDirty }: {
  itemId: string;
  images: ExistingImage[];
  onDirty?: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [failed, setFailed] = useState<FailedUpload[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [modified, setModified] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = progress !== null || pending;
  const index = Math.max(0, images.findIndex((img) => img.id === selected));
  const current = images[index];
  const dirty = busy || failed.length > 0 || images.some((img) => modified.includes(img.id));

  useEffect(() => { onDirty?.(dirty); }, [onDirty, dirty]);

  function editAlt(id: string, changed: boolean) {
    setModified((ids) => changed ? Array.from(new Set([...ids, id])) : ids.filter((x) => x !== id));
  }

  async function upload(files: File[], retry = false) {
    if (!files.length || busy) return;
    setError(null);
    const problems: FailedUpload[] = retry ? [] : [...failed];
    if (retry) setFailed([]);
    for (const [i, file] of files.entries()) {
      setProgress(`${i + 1} из ${files.length}`);
      try {
        const supabase = createClient();
        const img = await prepareImage(file, browserCodec);
        const path = await uploadPrepared(supabase, `items/${itemId}`, img);
        const res = await registerUpload(supabase, path, (storage_path) =>
          addItemImage({
            item_id: itemId,
            storage_path,
            width: img.width,
            height: img.height,
            blur_data_url: img.blurDataUrl,
          }),
        );
        if (!res.ok) problems.push({ file, error: res.error ?? NETWORK_ERROR });
      } catch (err) {
        problems.push({ file, error: err instanceof UploadError ? err.message : "не удалось загрузить" });
      }
    }
    setProgress(null);
    setFailed(problems);
    router.refresh();
  }

  function change(action: () => Promise<ActionState>) {
    setError(null);
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) setError(result.error ?? NETWORK_ERROR);
        // Ошибка удаления из Storage возможна и после снятия фото с предмета.
        router.refresh();
      } catch {
        setError(NETWORK_ERROR);
      }
    });
  }

  return (
    <section className="editor-photos">
      <div className="editor-photos-heading">
        <h2>Фотографии <small>{images.length}</small></h2>
        <label className="editor-link relative focus-within:ring-2 focus-within:ring-offset-2">
          <Plus aria-hidden size={17} />Добавить фото
          <input
            id="item-photos"
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            onChange={(e) => {
              const files = Array.from(e.currentTarget.files ?? []);
              e.currentTarget.value = "";
              void upload(files);
            }}
            className="sr-only"
          />
        </label>
      </div>
      {current ? (
        <>
          <div className="editor-gallery">
            <div className="editor-thumbs">
              {images.map((img, i) => (
                <button
                  type="button"
                  key={img.id}
                  data-image-size={img.width && img.height ? `${img.width}×${img.height}` : undefined}
                  title={img.width && img.height ? `${img.width}×${img.height}` : undefined}
                  aria-label={`Показать фото ${i + 1}`}
                  aria-pressed={i === index}
                  onClick={() => setSelected(img.id)}
                >
                  <Image src={imageUrl(img.storage_path, { width: 300 })} alt={img.alt_ru ?? ""} fill sizes="64px" className="object-contain" />
                  {modified.includes(img.id) && <span aria-label="Описание не сохранено">!</span>}
                </button>
              ))}
              <button type="button" aria-label="Загрузить ещё фотографии" disabled={busy} onClick={() => fileInput.current?.click()}>
                <Plus size={19} aria-hidden />
              </button>
            </div>
            <div className="editor-image">
              <Image src={imageUrl(current.storage_path)} alt={current.alt_ru ?? ""} fill sizes="(max-width: 959px) 90vw, 55vw" className="object-contain" />
              {index === 0 && <span>Обложка каталога</span>}
              <button type="button" aria-label="Увеличить фото" onClick={() => dialog.current?.showModal()}>
                <Expand size={18} aria-hidden />
              </button>
              <button type="button" aria-expanded={expanded} aria-controls="image-tools" onClick={() => setExpanded(!expanded)}>
                Действия с фото <ChevronDown size={16} aria-hidden />
              </button>
              <span>{index + 1} / {images.length}</span>
            </div>
          </div>
          <dialog className="editor-zoom" ref={dialog} aria-label="Фотография предмета">
            <Image src={imageUrl(current.storage_path)} alt={current.alt_ru ?? ""} fill sizes="100vw" className="object-contain" />
            <button type="button" className="editor-link" aria-label="Закрыть фото" onClick={() => dialog.current?.close()}><X size={24} aria-hidden /></button>
          </dialog>
          <div id="image-tools" hidden={!expanded}>
            <p className="editor-note">Первое фото служит обложкой каталога. Изменения фотографий сохраняются отдельно. Описание сохраняется при выходе из поля.</p>
            {images.map((img, i) => (
              <div key={img.id} hidden={index !== i}>
                <AltField id={img.id} alt={img.alt_ru} n={i + 1} onChange={editAlt} />
                <fieldset disabled={busy} className="editor-image-tools">
                  <label>
                    <input type="checkbox" checked={Boolean(img.shows_mark)} onChange={(e) => {
                      const next = e.target.checked;
                      change(() => updateItemImageShowsMark(img.id, next));
                    }} />
                    Фото клейма
                  </label>
                  <button type="button" title="Левее" className="size-8" disabled={i === 0} aria-label={`Фото ${i + 1} левее`}
                    onClick={() => {
                      setSelected(img.id);
                      change(() => moveItemImage(itemId, img.id, "up"));
                    }}><ArrowLeft size={17} aria-hidden /></button>
                  <button type="button" title="Правее" className="size-8" disabled={i === images.length - 1} aria-label={`Фото ${i + 1} правее`}
                    onClick={() => {
                      setSelected(img.id);
                      change(() => moveItemImage(itemId, img.id, "down"));
                    }}><ArrowRight size={17} aria-hidden /></button>
                  {i > 0 && (
                    <button type="button" className="editor-link" aria-label={`Сделать фото ${i + 1} обложкой`}
                      onClick={() => change(() => setPrimaryImage(itemId, img.id))}>
                      Сделать обложкой
                    </button>
                  )}
                  <button type="button" className="text-red-700" aria-label={`Удалить фото ${i + 1}`} onClick={() => {
                    if (confirm(`Удалить фото ${i + 1}? Файл удаляется из хранилища безвозвратно.`)) change(() => deleteItemImage(img.id));
                  }}>Удалить</button>
                </fieldset>
              </div>
            ))}
          </div>
        </>
      ) : (
        <button type="button" disabled={busy} className="editor-empty-photo" onClick={() => fileInput.current?.click()}>
          <ImagePlus size={26} strokeWidth={1.5} aria-hidden />
          Первое фото служит обложкой каталога. Выберите один или несколько снимков до 25 МБ каждый.
        </button>
      )}
      {progress && <p role="status" className="editor-note">Загрузка… {progress}</p>}
      {pending && <p role="status" className="editor-note">Сохранение изменений фото…</p>}
      {error && <p role="alert" className="editor-error">{error}</p>}
      {!!failed.length && (
        <div className="editor-upload-errors">
          <p role="alert" className="editor-error">{failed.map(({ file, error }) => `${file.name}: ${error}`).join("\n")}</p>
          <button type="button" className="editor-link" disabled={busy} onClick={() => upload(failed.map((t) => t.file), true)}>Повторить неудачные ({failed.length})</button>
          <button type="button" className="editor-link" disabled={busy} onClick={() => setFailed([])}>Убрать из очереди</button>
        </div>
      )}
    </section>
  );
}
