"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { saveItem } from "@/app/(admin)/admin/actions";
import type { AdminItemEdit } from "@/lib/queries/admin";
import type { MarkOption } from "@/lib/queries/admin-reference";
import type { ItemStatus } from "@/types/database";
import { itemHasPublicPage } from "@/lib/admin/public-page";
import { statusLabel } from "@/lib/format";
import { SAVED_NO_ROW, SAVED_ROW_TIMEOUT_MS } from "./saved-row";
import { ImageUploader } from "./ImageUploader";
import { DeleteItemButton } from "./DeleteItemButton";
import { ItemMarks } from "./ItemMarks";
import { fieldProps, ItemField, ItemFields, type ItemOptions } from "./ItemFields";
import { useUnsavedItem } from "./useUnsavedItem";

const TABS = [
  ["basic", "Основное", "Основное"],
  ["specs", "Характеристики", "Параметры"],
  ["marks", "Марки и клейма", "Клейма"],
  ["seo", "SEO", "SEO"],
] as const;
type Tab = (typeof TABS)[number][0];

const CHECKLIST = [
  ["title_ru", "Указать название"],
  ["category_id", "Выбрать категорию"],
  ["description_ru", "Добавить описание"],
  ["condition", "Указать состояние"],
  ["seo_description", "Добавить описание для поиска"],
] as const;

export function ItemForm({
  item,
  options,
  markOptions = [],
}: {
  item?: AdminItemEdit;
  options: ItemOptions;
  markOptions?: MarkOption[];
}) {
  const router = useRouter();
  const submitting = useRef(false);
  const focusSaved = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Tab>("basic");
  const [state, setState] = useState<Awaited<ReturnType<typeof saveItem>>>({});
  const [pending, start] = useTransition();
  const [savedFrom, setSavedFrom] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [marksDirty, setMarksDirty] = useState(false);
  const [photosDirty, setPhotosDirty] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [values, setValues] = useState<FormData | null>(null);
  const [base, setBase] = useState(item);
  const version = base?.updated_at ?? null;
  const errors = state.fieldErrors ?? {};

  // Фотографии и марки обновляют RSC независимо. Чужая новая версия не должна ни
  // перемонтировать грязные поля, ни подменить expected_updated_at под старым вводом.
  const newer = item && item.updated_at !== version;
  if (newer && !dirty) {
    setBase(item);
    setValues(null);
  }
  const waiting = savedFrom !== null && version === savedFrom;
  const awaitingRow = waiting && !timedOut;
  const busy = pending || awaitingRow || deleting;
  const showSaved = state.ok && !awaitingRow && !dirty && !marksDirty && !photosDirty;
  const unsaved = dirty || marksDirty || photosDirty;
  useUnsavedItem(unsaved);

  useEffect(() => {
    if (!awaitingRow) return;
    const timer = setTimeout(() => setTimedOut(true), SAVED_ROW_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [awaitingRow]);

  // Поля других вкладок скрыты, но остаются в FormData. Открываем вкладку до focus().
  function reveal(name: string) {
    const control = formRef.current?.elements.namedItem(name);
    if (!(control instanceof HTMLElement)) return;
    const panel = control.closest('[role="tabpanel"]');
    const tab = TABS.find(([id]) => panel?.id === `panel-${id}`);
    if (tab) setActive(tab[0]);
  }

  useEffect(() => {
    if (busy) return;
    if (showSaved && focusSaved.current) {
      statusRef.current?.focus();
      focusSaved.current = false;
    } else if (state.error) {
      const first = Object.keys(state.fieldErrors ?? {})[0];
      const field = first && formRef.current?.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
      else errorRef.current?.focus();
    }
  }, [state, showSaved, busy]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || submitting.current) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const invalid = form.querySelector<HTMLInputElement>(":is(input,textarea,select):invalid");
    if (invalid) {
      reveal(invalid.name);
      const error = invalid.validity.valueMissing
        ? invalid.name === "price" ? "Укажите цену или выберите «По запросу»." : "Укажите название."
        : invalid.name === "price" ? "Введите цену с точностью до сотых." : "Введите целое число.";
      setState({ error, fieldErrors: { [invalid.name]: error } });
      return;
    }
    if (data.get("price_on_request") === "on") data.delete("price");
    const returnSale = (e.nativeEvent as SubmitEvent).submitter?.id === "return-sale";
    if (returnSale && base?.status === "sold") {
      if (!confirm("Вернуть предмет в продажу и сохранить правки? Он снова станет доступен для покупки.")) return;
      data.set("status", "in_stock");
      data.set("confirm_return", "yes");
    } else if (base) {
      const next = data.get("status") as ItemStatus;
      if (itemHasPublicPage(next) !== itemHasPublicPage(base.status)) {
        const action = itemHasPublicPage(next) ? "Опубликовать на витрине" : "Снять с витрины";
        if (!confirm(`${action} со статусом «${statusLabel[next]}»?`)) return;
      }
    }
    submitting.current = true;
    setState({});
    setSavedFrom(null);
    setTimedOut(false);
    start(async () => {
      // onSubmit вместо action: React 19 не вызовет form.reset() после отказа.
      try {
        const res = await saveItem({}, data);
        if (res.ok) {
          focusSaved.current = true;
          setSavedFrom(version);
          setDirty(false);
          router.refresh();
        } else if (res.fieldErrors) {
          reveal(Object.keys(res.fieldErrors)[0]);
        }
        setState(res);
      } catch (error) {
        unstable_rethrow(error); // успешное создание вызывает redirect
        setState({ error: "Нет ответа от сервера. Ввод остался в форме. Проверьте соединение и повторите попытку." });
      } finally {
        submitting.current = false;
      }
    });
  }

  const missing = CHECKLIST.filter(([name]) => !String(values ? values.get(name) ?? "" : base?.[name] ?? "").trim());
  const needsPhoto = !item?.images.length;
  const onRequest = values ? values.get("price_on_request") === "on" : base?.price_on_request ?? true;
  const status = (values?.get("status") ?? base?.status ?? "draft") as ItemStatus;
  const conflict = state.conflict ?? (newer && dirty ? item : undefined);
  const saveLabel = deleting ? "Удаление…" : busy ? "Сохранение…" : item ? "Сохранить" : "Создать черновик";
  return (
    <>
      <div className="editor-actions">
        <p ref={statusRef} role={showSaved ? "status" : undefined} tabIndex={-1} aria-live="polite">
          {pending || awaitingRow ? "Подождите…" : dirty ? "Есть изменения" :
            marksDirty ? "Сохраните марки" : photosDirty ? "Проверьте фото" :
              showSaved ? waiting ? SAVED_NO_ROW : "Сохранено." : item ? "Без изменений" : "Новый предмет"}
        </p>
        <button type="submit" form="item-editor-form" className="admin-primary" disabled={busy}>{saveLabel}</button>
      </div>
      <form
        id="item-editor-form"
        method="post"
        ref={formRef}
        onSubmit={onSubmit}
        noValidate
        onChange={(e) => {
          if (!e.target.getAttribute("name")) return; // фото и марки сохраняются отдельно
          setDirty(true);
          setValues(new FormData(e.currentTarget));
        }}
      >
        {base && (
          <>
            <input type="hidden" name="id" value={base.id} />
            <input type="hidden" name="expected_updated_at" value={base.updated_at} />
          </>
        )}
        {(state.error || conflict) && (
          <div className="editor-alert" role="alert" ref={errorRef} tabIndex={-1}>
            {state.error ?? "В другой вкладке предмет уже изменён. Ваш ввод остался в форме."}
            {conflict && <p>Сейчас в базе — {conflict.title_ru}, «{statusLabel[conflict.status]}».</p>}
            {state.links?.map((link) => (
              <Link key={link.href} href={link.href} target="_blank" rel="noopener" prefetch={false}>{link.label} ↗</Link>
            ))}
            {conflict && !state.links?.length && item && (
              <Link href={`/admin/items/${item.id}/edit`} target="_blank" rel="noopener" prefetch={false}>Сравнить в новой вкладке ↗</Link>
            )}
          </div>
        )}
        <fieldset data-form-body disabled={busy} className="editor-grid">
          <div className="editor-main">
            {item ? (
              <ImageUploader itemId={item.id} images={item.images} onDirty={setPhotosDirty} />
            ) : (
              <p className="editor-draft">Введите название и создайте черновик. Затем можно добавить фотографии и марки, проверить цену и опубликовать предмет.</p>
            )}
            <div className="editor-tabs" role="tablist" aria-label="Данные предмета">
              {TABS.map(([id, name, short], index) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`tab-${id}`}
                  aria-label={name}
                  aria-selected={active === id}
                  aria-controls={`panel-${id}`}
                  tabIndex={active === id ? 0 : -1}
                  onClick={() => setActive(id)}
                  onKeyDown={(e) => {
                    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 }[e.key];
                    if (next === undefined) return;
                    e.preventDefault();
                    const target = TABS[(next + TABS.length) % TABS.length][0];
                    setActive(target);
                    document.getElementById(`tab-${target}`)?.focus();
                  }}
                >
                  <span>{name}</span><span>{short}</span>{id === "marks" && marksDirty && " •"}
                </button>
              ))}
            </div>
            <ItemFields key={version} item={base} options={options} active={active} errors={errors} />
            <div role="tabpanel" id="panel-marks" aria-labelledby="tab-marks" hidden={active !== "marks"}>
              <section>
                <h2>Марки и клейма</h2>
                {item ? (
                  <>
                    <p className="editor-note">Марки сохраняются отдельно. Отметьте «Фото клейма» в действиях с нужным снимком.</p>
                    <ItemMarks itemId={item.id} markIds={item.mark_ids ?? []} options={markOptions} onDirty={setMarksDirty} />
                  </>
                ) : <p className="editor-note">Марки можно добавить после создания черновика.</p>}
              </section>
            </div>
          </div>
          <aside className="editor-publication" key={version} aria-label="Публикация">
            <h2>Публикация</h2>
            <ItemField name="status" label="Статус" errors={errors}>
              <select {...fieldProps("status", errors)} defaultValue={base?.status ?? "draft"} data-status={status}>
                {(Object.keys(statusLabel) as ItemStatus[]).map((value) => (
                  <option key={value} value={value} disabled={(!base && value !== "draft") || (base?.status === "sold" && value !== "sold")}>
                    {statusLabel[value]}
                  </option>
                ))}
              </select>
              {base?.status === "sold" && (
                <button id="return-sale" type="submit" className="editor-link">Вернуть в продажу</button>
              )}
            </ItemField>
            <fieldset className="editor-price">
              <legend>Стоимость</legend>
              <div>
                <label><input className="sr-only" type="radio" name="price_on_request" value="on" defaultChecked={base?.price_on_request ?? true} />По запросу</label>
                <label><input className="sr-only" type="radio" name="price_on_request" value="off" defaultChecked={base && !base.price_on_request} />Указать цену</label>
              </div>
            </fieldset>
            <div hidden={onRequest}>
              <div className="editor-pair">
                <ItemField name="price" label="Цена" errors={errors}>
                  <input {...fieldProps("price", errors)} type="number" step="0.01" inputMode="decimal" defaultValue={base?.price ?? ""} disabled={onRequest} required={!onRequest} />
                </ItemField>
                <ItemField name="currency" label="Валюта" errors={errors}>
                  <select {...fieldProps("currency", errors)} defaultValue={base?.currency ?? "RUB"}>
                    {["RUB", "USD", "EUR"].map((value) => <option key={value}>{value}</option>)}
                  </select>
                </ItemField>
              </div>
            </div>
            {onRequest && base?.price != null && <p className="editor-note">После сохранения прежняя цена будет удалена.</p>}
            <label className="editor-switch">
              Вверху списка выбора для витрины
              <input type="checkbox" name="is_featured" defaultChecked={base?.is_featured} />
            </label>
            <Link href="/admin/showcase" className="editor-inquiries">Настроить витрину <ArrowRight size={15} aria-hidden /></Link>
            <div className="editor-completion">
              <strong>Заполнено {6 - missing.length - Number(needsPhoto)} из 6 пунктов</strong>
              {missing.length > 0 ? (
                <button type="button" className="editor-link" onClick={() => {
                  const name = missing[0][0];
                  reveal(name);
                  requestAnimationFrame(() => document.getElementById(name)?.focus());
                }}>{missing[0][1]}<ArrowRight size={16} aria-hidden /></button>
              ) : needsPhoto && item ? (
                <button type="button" className="editor-link" onClick={() => document.getElementById("item-photos")?.focus()}>
                  Добавить фотографию<ArrowRight size={16} aria-hidden />
                </button>
              ) : null}
            </div>
            {item && (
              <>
                <Link className="editor-inquiries" href={"/admin/interests?item=" + item.id} prefetch={false}>
                  Интересанты по предмету<ChevronRight size={17} aria-hidden />
                </Link>
                <Link className="editor-inquiries" href={`/admin/inquiries?item=${item.id}`} prefetch={false}>
                  Заявки по предмету<ChevronRight size={17} aria-hidden />
                </Link>
                {!item.published_at && item.status === "draft" ? (
                  <DeleteItemButton id={item.id} version={base?.updated_at ?? item.updated_at} onPending={setDeleting} />
                ) : (
                  <p className="editor-note">{item.status === "sold" ? "Страница проданного предмета остаётся на витрине." :
                    item.published_at ? "Чтобы снять предмет с витрины, выберите «В архиве». Опубликованный предмет удалить нельзя." :
                      "Чтобы удалить этот предмет, сначала верните его в черновики."}</p>
                )}
              </>
            )}
          </aside>
        </fieldset>
      </form>
    </>
  );
}
