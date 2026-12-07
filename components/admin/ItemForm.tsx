"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveItem, type ActionState } from "@/app/(admin)/admin/actions";
import type { AdminItemEdit, TaxonomyOption } from "@/lib/queries/admin";
import { SAVED_NO_ROW, SAVED_ROW_TIMEOUT_MS } from "@/components/admin/saved-row";

interface Options {
  categories: TaxonomyOption[];
  eras: TaxonomyOption[];
  makers: TaxonomyOption[];
  materials: TaxonomyOption[];
  techniques: TaxonomyOption[];
}

const CONDITIONS = [
  ["mint", "Идеальное"],
  ["excellent", "Отличное"],
  ["good", "Хорошее"],
  ["fair", "Удовлетворительное"],
  ["restored", "Реставрировано"],
  ["as_is", "Как есть"],
] as const;

const STATUSES = [
  ["draft", "Черновик"],
  ["in_stock", "В наличии"],
  ["reserved", "В резерве"],
  ["sold", "Продано"],
  ["archived", "В архиве"],
] as const;

const input =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500";
const label = "mb-1 block text-sm font-medium text-stone-600";

export function ItemForm({
  item,
  options,
}: {
  item?: AdminItemEdit;
  options: Options;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors ?? {};
  /** Пометка поля с ошибкой: aria-invalid и ссылка на текст ошибки под полем. */
  const invalid = (name: string) =>
    errors[name] ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` } : {};

  // Не <form action>: после action React 19 сам вызывает form.reset(). Сброс возвращает каждый
  // <select> к значению на момент монтирования (повторное «Сохранить» записало бы старый статус и
  // раздел, C-01) и стирает ввод после ошибки (C-02). Отправка через onSubmit формы не сбрасывает:
  // после ошибки на месте всё введённое. После успеха действие обновляет страницу, у формы новый
  // key (updated_at предмета) — она монтируется заново из сохранённой строки, как после перезагрузки.
  //
  // Окно между ответом «ok» и приходом сохранённой строки (п. 12): форма перемонтируется только
  // с новым updated_at, и всё, что владелец успел бы набрать между «Сохранено» и перемонтированием,
  // пропало бы. Поэтому до прихода строки форма закрыта для ввода («Сохранение…»), а «Сохранено»
  // появляется вместе с сохранённой строкой.
  const version = item?.updated_at ?? null;
  /** updated_at предмета на момент удачного сохранения — ждём строку новее. */
  const [savedFrom, setSavedFrom] = useState<string | null>(null);
  /** Строка не пришла за SAVED_ROW_TIMEOUT_MS (связь пропала) — форма снова открыта. */
  const [timedOut, setTimedOut] = useState(false);
  const waitingForRow = savedFrom !== null && savedFrom === version;
  const awaitingRow = waitingForRow && !timedOut;
  const busy = pending || awaitingRow;
  const showSaved = Boolean(state.ok) && !awaitingRow;
  /** После удачного сохранения фокус — на «Сохранено» (поле, где он был, перемонтировано). */
  const focusSaved = useRef(false);
  const statusRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!awaitingRow) return;
    const t = setTimeout(() => setTimedOut(true), SAVED_ROW_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [awaitingRow]);

  useEffect(() => {
    if (focusSaved.current && showSaved) {
      statusRef.current?.focus();
      focusSaved.current = false;
    }
  }, [showSaved, version]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const from = version;
    setState({});
    setSavedFrom(null);
    setTimedOut(false);
    start(async () => {
      // Новый предмет: действие уводит в редактор (redirect) — сюда возвращаемся только с ошибкой.
      const res = await saveItem({}, fd);
      if (res.ok) {
        setSavedFrom(from);
        focusSaved.current = true;
        // Строка обычно приходит с ответом действия (revalidatePath); refresh — на случай, если нет.
        router.refresh();
      }
      setState(res);
    });
  }

  // После ошибки — фокус на первое отмеченное поле: форма длинная, ошибка может быть вне экрана.
  useEffect(() => {
    const first = state.fieldErrors && Object.keys(state.fieldErrors)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  return (
    <form
      key={item?.updated_at ?? "new"}
      ref={formRef}
      onSubmit={onSubmit}
      className="max-w-3xl space-y-6"
    >
      {item && <input type="hidden" name="id" value={item.id} />}
      {/* Пока идёт сохранение и пока не пришла сохранённая строка — ввод закрыт (п. 12). */}
      <fieldset data-form-body disabled={busy} className="min-w-0 space-y-6">

        <Section title="Основное">
          <Field label="Название *" name="title_ru" errors={errors}>
            <input id="title_ru" name="title_ru" required defaultValue={item?.title_ru} className={input} {...invalid("title_ru")} />
          </Field>
          <Field label="Подзаголовок" name="subtitle_ru">
            <input id="subtitle_ru" name="subtitle_ru" defaultValue={item?.subtitle_ru ?? ""} className={input} />
          </Field>
          <Field label="Адрес страницы (slug), можно оставить пустым" name="slug" errors={errors}>
            <input
              id="slug"
              name="slug"
              defaultValue={item?.slug ?? ""}
              className={input}
              placeholder="генерируется из названия"
              {...invalid("slug")}
            />
            <p className="mt-1 text-sm text-stone-600">
              Латиница, цифры и дефисы; кириллица и пробелы станут латиницей: «Ваза Мейсен» → vaza-meisen.
            </p>
          </Field>
          <Field label="Описание" name="description_ru">
            <textarea id="description_ru" name="description_ru" rows={5} defaultValue={item?.description_ru ?? ""} className={input} />
          </Field>
          <Field label="Провенанс" name="provenance_ru">
            <textarea id="provenance_ru" name="provenance_ru" rows={2} defaultValue={item?.provenance_ru ?? ""} className={input} />
          </Field>
        </Section>

        <Section title="Классификация">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Категория" name="category_id">
              <Select name="category_id" value={item?.category_id} options={options.categories} />
            </Field>
            <Field label="Эпоха" name="era_id">
              <Select name="era_id" value={item?.era_id} options={options.eras} />
            </Field>
            <Field label="Мастер / автор" name="maker_id">
              <Select name="maker_id" value={item?.maker_id} options={options.makers} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Group label="Материалы">
              <CheckGroup name="material_ids" options={options.materials} selected={item?.material_ids} />
            </Group>
            <Group label="Техники">
              <CheckGroup name="technique_ids" options={options.techniques} selected={item?.technique_ids} />
            </Group>
          </div>
        </Section>

        <Section title="Датировка и состояние">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Год (текст)" name="year_made_text">
              <input id="year_made_text" name="year_made_text" defaultValue={item?.year_made_text ?? ""} className={input} placeholder="около 1890" />
            </Field>
            <Field label="Год от" name="year_made_from" errors={errors}>
              <input
                id="year_made_from"
                name="year_made_from"
                type="number"
                defaultValue={item?.year_made_from ?? ""}
                className={input}
                {...invalid("year_made_from")}
              />
            </Field>
            <Field label="Год до" name="year_made_to" errors={errors}>
              <input
                id="year_made_to"
                name="year_made_to"
                type="number"
                defaultValue={item?.year_made_to ?? ""}
                className={input}
                {...invalid("year_made_to")}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Состояние" name="condition">
              <select id="condition" name="condition" defaultValue={item?.condition ?? ""} className={input}>
                <option value="">—</option>
                {CONDITIONS.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Описание состояния (видно на витрине)" name="condition_note_ru">
              <textarea
                id="condition_note_ru"
                name="condition_note_ru"
                rows={3}
                defaultValue={item?.condition_note_ru ?? ""}
                className={input}
              />
            </Field>
          </div>
        </Section>

        <Section title="Размеры (мм)">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {(["length_mm", "width_mm", "height_mm", "depth_mm", "diameter_mm", "weight_g"] as const).map((k) => (
              <Field key={k} label={dimLabel[k]} name={k} errors={errors}>
                <input id={k} name={k} type="number" defaultValue={item?.[k] ?? ""} className={input} {...invalid(k)} />
              </Field>
            ))}
          </div>
        </Section>

        <Section title="Цена и статус">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Цена" name="price" errors={errors}>
              <input
                id="price"
                name="price"
                type="number"
                step="0.01"
                defaultValue={item?.price ?? ""}
                className={input}
                {...invalid("price")}
              />
              <p className="mt-1 text-sm text-stone-600">Оставьте пустым, если цена по запросу.</p>
            </Field>
            <Field label="Валюта" name="currency">
              <select id="currency" name="currency" defaultValue={item?.currency ?? "RUB"} className={input}>
                <option value="RUB">RUB</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </Field>
            <Field label="Статус" name="status">
              <select id="status" name="status" defaultValue={item?.status ?? "draft"} className={input}>
                {STATUSES.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="price_on_request" defaultChecked={item ? item.price_on_request : true} />
              Цена по запросу
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_featured" defaultChecked={item?.is_featured} />
              В избранном на главной
            </label>
          </div>
        </Section>

        <Section title="SEO">
          <Field label="SEO Title" name="seo_title">
            <input id="seo_title" name="seo_title" defaultValue={item?.seo_title ?? ""} className={input} />
          </Field>
          <Field label="SEO Description" name="seo_description">
            <textarea id="seo_description" name="seo_description" rows={2} defaultValue={item?.seo_description ?? ""} className={input} />
          </Field>
        </Section>

        {state.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        {showSaved && (
          <p ref={statusRef} tabIndex={-1} role="status" className="text-sm text-green-700 outline-none">
            {waitingForRow ? SAVED_NO_ROW : "Сохранено."}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
          >
            {busy ? "Сохранение…" : item ? "Сохранить" : "Создать"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/items")}
            className="rounded-md border border-stone-300 px-5 py-2.5 text-sm hover:bg-stone-50"
          >
            К списку
          </button>
        </div>
      </fieldset>
    </form>
  );
}

const dimLabel: Record<string, string> = {
  length_mm: "Длина",
  height_mm: "Высота",
  width_mm: "Ширина",
  depth_mm: "Глубина",
  diameter_mm: "Диаметр",
  weight_g: "Вес (г)",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-lg border border-stone-200 bg-white p-5">
      <legend className="px-1 text-sm font-semibold text-stone-700">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * Поле формы: подпись — настоящий <label for>, поле — с id = имя поля (C-08). Под полем — текст его
 * ошибки с id `<name>-error`.
 */
function Field({
  label: l,
  name,
  errors,
  children,
}: {
  label: string;
  /** Имя (и id) поля формы. */
  name: string;
  errors?: Record<string, string>;
  children: React.ReactNode;
}) {
  const error = errors?.[name];
  return (
    <div>
      <label htmlFor={name} className={label}>
        {l}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Группа флажков: подпись группы — <legend> (у флажков свои подписи). */
function Group({ label: l, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className={label}>{l}</legend>
      {children}
    </fieldset>
  );
}

function Select({
  name,
  value,
  options,
}: {
  name: string;
  value?: string | null;
  options: TaxonomyOption[];
}) {
  return (
    <select id={name} name={name} defaultValue={value ?? ""} className={input}>
      <option value="">—</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>{o.name_ru}</option>
      ))}
    </select>
  );
}

function CheckGroup({
  name,
  options,
  selected,
}: {
  name: string;
  options: TaxonomyOption[];
  selected?: string[];
}) {
  const set = new Set(selected ?? []);
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label
          key={o.id}
          className="flex items-center gap-1.5 rounded-md border border-stone-300 px-2.5 py-1 text-sm"
        >
          <input type="checkbox" name={name} value={o.id} defaultChecked={set.has(o.id)} />
          {o.name_ru}
        </label>
      ))}
      {options.length === 0 && <span className="text-sm text-stone-600">нет значений</span>}
    </div>
  );
}
