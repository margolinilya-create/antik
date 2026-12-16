"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { Check, ChevronDown } from "lucide-react";
import { saveShowcase } from "@/app/(admin)/admin/showcase/actions";
import { imageUrl } from "@/lib/supabase/storage";
import { useUnsavedItem } from "./useUnsavedItem";

type Photo = { id: string; storage_path: string; is_primary: boolean; sort_order: number };
export type Option = {
  id: string; title_ru: string; slug: string; category_id: string | null;
  is_featured: boolean; images: Photo[];
};
export type Slot = {
  slot: string; item_id: string | null; image_id: string | null;
  caption_ru: string; mobile_caption_ru: string; updated_at: string;
};
type Section = { id: string; name_ru: string };

function preview(photo?: Photo) {
  return photo ? imageUrl(photo.storage_path) : "/hero-gallery.jpg";
}

type EditorProps = {
  items: Option[];
  slot?: Slot;
  section?: Section;
  onDirty: (key: string, dirty: boolean) => void;
};

function CoverEditor({ items, slot, section, onDirty }: EditorProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [original, setOriginal] = useState(slot);
  const initial = items.find((item) => item.id === original?.item_id);
  const initialPhoto = initial?.images.find((photo) => photo.id === original?.image_id) ?? initial?.images[0];
  const savedCaption = initial ? original?.caption_ru ?? "" : "";
  const savedMobile = initial ? original?.mobile_caption_ru ?? "" : "";
  const [id, setId] = useState(original?.item_id ?? "");
  const [image, setImage] = useState(initialPhoto?.id ?? "");
  const [caption, setCaption] = useState(savedCaption);
  const [mobile, setMobile] = useState(savedMobile);
  const item = items.find((candidate) => candidate.id === id);
  const automatic = section ? items[0] : undefined;
  const photo = item?.images.find((p) => p.id === image) ?? automatic?.images[0];
  const dirty = id !== (original?.item_id ?? "") || image !== (initialPhoto?.id ?? "")
    || caption !== savedCaption || mobile !== savedMobile;
  const unavailableId = !initial && original?.item_id;
  const key = section?.id ?? "home";
  useEffect(() => {
    onDirty(key, dirty || pending);
    return () => onDirty(key, false);
  }, [dirty, key, pending, onDirty]);

  function choose(next: string, cancel = false) {
    const changed = caption !== (initial?.id === id ? savedCaption : "")
      || mobile !== (initial?.id === id ? savedMobile : "");
    if (!cancel && changed && !confirm("Сменить предмет и сбросить несохранённые подписи?")) return;
    const candidate = items.find((option) => option.id === next);
    const restore = candidate && candidate.id === initial?.id;
    setId(next);
    setImage((restore ? initialPhoto : candidate?.images[0])?.id ?? "");
    setCaption(restore ? savedCaption : "");
    setMobile(restore ? savedMobile : "");
  }

  function save() {
    setError("");
    if (mobile.trim() && !caption.trim()) {
      setError("Сначала добавьте основную подпись.");
      return;
    }
    start(async () => {
      try {
        const result = await saveShowcase({
          version: original?.updated_at ?? null, categoryId: section?.id ?? null,
          itemId: id || null, imageId: image || null, caption, mobile,
        });
        if (!result.version) {
          setError(result.error ?? "Не удалось сохранить выбор.");
          return;
        }
        setOriginal({ slot: section?.id ?? "home", item_id: id || null, image_id: image || null,
          caption_ru: caption.trim(), mobile_caption_ru: mobile.trim(), updated_at: result.version });
        setCaption(caption.trim());
        setMobile(mobile.trim());
        setSaved(true);
      } catch {
        setError("Связь прервалась. Обновите страницу, чтобы проверить результат.");
      }
    });
  }

  const editor = (
    <form data-showcase-form="" aria-label={section?.name_ru ?? "Главная страница"}
      onSubmit={(event) => { event.preventDefault(); save(); }}
      onChange={() => { setError(""); setSaved(false); }}>
      <fieldset disabled={pending}>
        <div className="showcase-preview">
          <div className="showcase-image">
            {(photo || !section) && <Image src={preview(photo)} fill alt={item?.title_ru ?? automatic?.title_ru ?? "Галерея"}
              sizes="(max-width: 760px) 90vw, 42vw" className={photo ? "object-contain" : "object-cover"} />}
          </div>
          {item && item.images.length > 1 && (
            <div className="showcase-strip" role="group" aria-label="Первое фото">
              {item.images.map((p, index) => (
                <button key={p.id} type="button" aria-label={`Фото ${index + 1}`} aria-pressed={p.id === image}
                  onClick={() => { setImage(p.id); setError(""); setSaved(false); }}>
                  <Image src={preview(p)} fill alt="" sizes="64px" className="object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="showcase-fields">
          {!section && <h2>Главная страница</h2>}
          <label>
            <span>{section ? "Обложка раздела" : "Предмет в центре внимания"}</span>
            <select value={id} onChange={(event) => choose(event.target.value)}>
              {unavailableId && <option value={unavailableId} disabled>Предыдущий предмет недоступен</option>}
              <option value="">{section ? "Автоматически" : "Общая фотография галереи"}</option>
              {items.map((option) => (
                <option key={option.id} value={option.id}>{option.is_featured ? "★ " : ""}{option.title_ru} · {option.slug}</option>
              ))}
            </select>
          </label>
          {unavailableId && !dirty && <p role="status">Сейчас действует автоматическая замена. Прежний выбор вернётся, когда предмет снова будет доступен.</p>}
          <p>{section ? "Автоматически выбирается последнее поступление с фото в этом разделе."
            : "Выбранное фото откроется первым на главной и в карточке. Обложка каталога сохранится."}</p>
          {!section && item && (
            <>
              <label>
                <span>Подпись <small>{caption.length} / 220</small></span>
                <textarea rows={3} maxLength={220} value={caption} onChange={(event) => setCaption(event.target.value)} />
              </label>
              <label>
                <span>Короткая подпись для телефона <small>{mobile.length} / 110</small></span>
                <textarea rows={2} maxLength={110} value={mobile} placeholder="По умолчанию используется основная подпись"
                  onChange={(event) => setMobile(event.target.value)} />
              </label>
            </>
          )}
          <div className="showcase-actions">
            <button type="submit" className="admin-primary" disabled={!dirty || pending}>
              {pending ? "Сохраняем…" : "Сохранить"}
            </button>
            {dirty && <button type="button" onClick={() => { choose(original?.item_id ?? "", true); setError(""); }}>Отменить</button>}
            {saved && !dirty && <span role="status"><Check size={16} aria-hidden />Сохранено</span>}
          </div>
          {error && <div role="alert">{error}</div>}
        </div>
      </fieldset>
    </form>
  );

  if (!section) return editor;
  const current = initialPhoto ?? automatic?.images[0];
  return (
    <details>
      <summary>
        <span className="showcase-icon">
          {current && <Image src={preview(current)} fill sizes="68px" alt="" className="object-contain" />}
        </span>
        <strong>{section.name_ru}</strong>
        <span>{initial?.title_ru ?? (current ? "Автоматически" : "Нет предметов с фото")}</span>
        <ChevronDown size={18} aria-hidden />
      </summary>
      {editor}
    </details>
  );
}

export function ShowcaseEditor({ items, slots, sections }: { items: Option[]; slots: Slot[]; sections: Section[] }) {
  const [changed, setChanged] = useState<string[]>([]);
  useUnsavedItem(changed.length > 0);
  const onDirty = useCallback((key: string, dirty: boolean) => {
    setChanged((keys) => {
      if (keys.includes(key) === dirty) return keys;
      return dirty ? [...keys, key] : keys.filter((entry) => entry !== key);
    });
  }, []);
  const byPriority = [...items].sort((a, b) => Number(b.is_featured) - Number(a.is_featured)
    || a.title_ru.localeCompare(b.title_ru, "ru"));
  return (
    <>
      <CoverEditor onDirty={onDirty} items={byPriority} slot={slots.find((s) => s.slot === "home")} />
      <section>
        <h2>Обложки разделов</h2>
        <p>На главной видны все обложки. На странице разделов — первые три на компьютере и четыре на телефоне.</p>
        {sections.map((section) => (
          <CoverEditor onDirty={onDirty} key={section.id} section={section} slot={slots.find((s) => s.slot === section.id)}
            items={items.filter((item) => item.category_id === section.id)} />
        ))}
      </section>
    </>
  );
}
