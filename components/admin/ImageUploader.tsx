"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { prepareImage, UploadError } from "@/lib/images/prepare";
import { browserCodec } from "@/lib/images/browser-codec";
import { registerUpload, uploadPrepared } from "@/lib/images/upload";
import { imageUrl } from "@/lib/supabase/storage";
import {
  addItemImage,
  deleteItemImage,
  setPrimaryImage,
  updateItemImageAlt,
  moveItemImage,
} from "@/app/(admin)/admin/actions";
import { updateItemImageShowsMark } from "@/app/(admin)/admin/items/marks-actions";

/**
 * Per-image alt-text field. Saves on blur when changed. Ошибка — красная рамка и текст под полем;
 * введённое остаётся, и следующий уход с поля сохраняет снова.
 */
function AltField({ id, alt, n }: { id: string; alt: string | null; n: number }) {
  const [value, setValue] = useState(alt ?? "");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const errorId = `alt-error-${id}`;
  return (
    <div>
      <input
        value={value}
        disabled={pending}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => {
          setValue(e.target.value);
          setSaved(false);
          setError(null);
        }}
        onBlur={() => {
          if (value.trim() !== (alt ?? "").trim()) {
            start(async () => {
              const res = await updateItemImageAlt(id, value);
              setError(res.error ?? null);
              setSaved(!res.error && Boolean(res.ok));
            });
          }
        }}
        placeholder="alt-текст"
        aria-label={`Описание фото ${n} (alt)`}
        title="Описание изображения (alt) — для SEO и доступности"
        className={`w-full rounded border px-1.5 py-0.5 text-[11px] outline-none focus:border-stone-500 ${
          error ? "border-red-700" : saved ? "border-green-400" : "border-stone-200"
        }`}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-0.5 text-[11px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** «Фото клейма»: такое фото показывается и на странице марки в справочнике. */
function ShowsMarkField({ id, checked }: { id: string; checked: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(checked);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <label className="flex items-center gap-1 text-[11px] text-stone-600">
        <input
          type="checkbox"
          checked={value}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.checked;
            setValue(next);
            setError(null);
            start(async () => {
              const res = await updateItemImageShowsMark(id, next);
              if (res.error) {
                setValue(!next);
                setError(res.error);
              } else router.refresh();
            });
          }}
        />
        фото клейма
      </label>
      {error && (
        <p role="alert" className="mt-0.5 text-[11px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

interface ExistingImage {
  id: string;
  storage_path: string;
  alt_ru: string | null;
  width: number | null;
  height: number | null;
  is_primary: boolean;
  shows_mark?: boolean;
}

export function ImageUploader({
  itemId,
  images,
}: {
  itemId: string;
  images: ExistingImage[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const problems: string[] = [];

    for (const [i, file] of files.entries()) {
      setProgress(`${i + 1} из ${files.length}`);
      try {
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
        if (res.error) problems.push(`${file.name}: ${res.error}`);
      } catch (err) {
        problems.push(`${file.name}: ${err instanceof UploadError ? err.message : "не удалось загрузить"}`);
      }
    }

    setBusy(false);
    setProgress(null);
    if (problems.length > 0) setError(problems.join("\n"));
    input.value = "";
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-stone-600">
        Обложка — первое фото. Стрелками меняйте порядок: фото, поставленное первым, становится обложкой.
      </p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {images.map((img, i) => (
          <div key={img.id} className="space-y-1">
            <div
              data-image-size={img.width && img.height ? `${img.width}×${img.height}` : undefined}
              title={img.width && img.height ? `${img.width}×${img.height}` : undefined}
              className="relative aspect-square overflow-hidden rounded-md border border-stone-200 bg-surface"
            >
              <Image
                src={imageUrl(img.storage_path, { width: 300 })}
                alt={img.alt_ru ?? ""}
                fill
                sizes="160px"
                className="object-contain"
              />
              {img.is_primary && (
                <span className="absolute left-1 top-1 rounded bg-stone-900/80 px-1.5 py-0.5 text-[10px] text-white">
                  Обложка
                </span>
              )}
              <div className="absolute right-1 top-1 flex gap-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={async () => {
                    const res = await moveItemImage(itemId, img.id, "up");
                    if (res.error) setError(res.error);
                    router.refresh();
                  }}
                  title="Левее"
                  aria-label={`Фото ${i + 1} левее`}
                  className="inline-flex size-7 items-center justify-center rounded bg-white/85 text-xs text-stone-700 hover:bg-white disabled:opacity-30"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={i === images.length - 1}
                  onClick={async () => {
                    const res = await moveItemImage(itemId, img.id, "down");
                    if (res.error) setError(res.error);
                    router.refresh();
                  }}
                  title="Правее"
                  aria-label={`Фото ${i + 1} правее`}
                  className="inline-flex size-7 items-center justify-center rounded bg-white/85 text-xs text-stone-700 hover:bg-white disabled:opacity-30"
                >
                  →
                </button>
              </div>
            </div>
            <div className="flex justify-between text-xs">
              {!img.is_primary && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await setPrimaryImage(itemId, img.id);
                    if (res.error) setError(res.error);
                    else router.refresh();
                  }}
                  aria-label={`Сделать фото ${i + 1} обложкой`}
                  className="text-stone-600 hover:text-stone-900"
                >
                  Сделать обложкой
                </button>
              )}
              <button
                type="button"
                aria-label={`Удалить фото ${i + 1}`}
                onClick={async () => {
                  // Удаление необратимо: строка и файл в хранилище уходят сразу (C-10).
                  if (!confirm(`Удалить фото ${i + 1}? Файл удаляется из хранилища безвозвратно.`)) return;
                  setError(null);
                  const res = await deleteItemImage(img.id);
                  if (res.error) setError(res.error);
                  router.refresh();
                }}
                className="ml-auto text-red-700 hover:text-red-900"
              >
                Удалить
              </button>
            </div>
            <AltField id={img.id} alt={img.alt_ru} n={i + 1} />
            <ShowsMarkField id={img.id} checked={Boolean(img.shows_mark)} />
          </div>
        ))}
      </div>

      {/* Поле файла — sr-only, а не display:none: до него доходит Tab, Enter/пробел открывают выбор
          файла, кольцо фокуса — на подписи (C-09). */}
      <label className="relative inline-block cursor-pointer rounded-md border border-dashed border-stone-400 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 focus-within:ring-2 focus-within:ring-stone-900 focus-within:ring-offset-2">
        {busy ? `Загрузка… ${progress ?? ""}` : "+ Добавить фото"}
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={busy}
          onChange={onFiles}
          className="sr-only"
        />
      </label>
      <p className="text-xs text-stone-600">
        До 25 МБ. Фото уменьшаются до 2560 px и сохраняются в WebP целиком, без обрезки.
      </p>
      {error && (
        <p className="whitespace-pre-line text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
