"use client";

import { saveMark } from "@/app/(admin)/admin/marks/actions";
import { COLORS, CONFIDENCE, MARK_TYPES, MOTIFS } from "@/lib/reference/vocab";
import { MARK_FORM_FIELDS, formKey } from "@/lib/admin/form-key";
import type { AdminMark, FactoryOption } from "@/lib/queries/admin-reference";
import { CheckList, Field, FormStatus, inputCls, invalidProps, useAdminForm } from "./form-kit";

const colorLabels = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, v.ru]));

/** Поля марки. Статус меняют кнопки публикации (MarkPublish), а не эта форма. */
export function MarkForm({ mark, factories }: { mark?: AdminMark; factories: FactoryOption[] }) {
  const { state, pending, formRef, onSubmit, errors } = useAdminForm(saveMark);
  const text = (name: keyof AdminMark, label: string, rows = 6, hint?: string) => (
    <Field label={label} name={name} errors={errors} hint={hint} className="sm:col-span-2">
      <textarea
        name={name}
        rows={rows}
        defaultValue={(mark?.[name] as string | null) ?? ""}
        className={inputCls}
        {...invalidProps(errors, name)}
      />
    </Field>
  );
  const line = (name: keyof AdminMark, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label} name={name} errors={errors}>
      <input
        name={name}
        defaultValue={(mark?.[name] as string | number | null) ?? ""}
        className={inputCls}
        {...extra}
        {...invalidProps(errors, name)}
      />
    </Field>
  );

  return (
    // После сохранения форма монтируется заново из сохранённой строки (§10).
    <form key={mark ? formKey(mark, MARK_FORM_FIELDS) : "new"} ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      {mark && <input type="hidden" name="id" value={mark.id} />}

      <section className="grid gap-4 sm:grid-cols-2">
        <Field label="Фабрика" name="maker_id" errors={errors}>
          <select name="maker_id" defaultValue={mark?.maker_id ?? ""} className={inputCls} {...invalidProps(errors, "maker_id")}>
            <option value="">—</option>
            {factories.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name_ru}
              </option>
            ))}
          </select>
        </Field>
        {line("name_ru", "Название марки")}
        {line("slug", "Адрес (slug)", { placeholder: "пусто — из названия" })}
        <Field label="Тип марки" name="mark_type" errors={errors}>
          <select name="mark_type" defaultValue={mark?.mark_type ?? ""} className={inputCls} {...invalidProps(errors, "mark_type")}>
            <option value="">—</option>
            {Object.entries(MARK_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {line("inscription_text", "Надпись (дословно)")}
        {line("inscription_translation_ru", "Перевод")}
        {line("inscription_translit", "Транслитерация")}
      </section>

      <section className="grid gap-4 sm:grid-cols-4">
        {line("year_from", "Год от", { inputMode: "numeric" })}
        {line("year_to", "Год до", { inputMode: "numeric" })}
        {line("period_text", "Период словами")}
        <Field label="Достоверность" name="confidence" errors={errors}>
          <select name="confidence" defaultValue={mark?.confidence ?? "low"} className={inputCls} {...invalidProps(errors, "confidence")}>
            {Object.entries(CONFIDENCE).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} — {v.hint}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm text-stone-700 sm:col-span-4">
          <input type="checkbox" name="is_approximate" defaultChecked={mark?.is_approximate ?? false} />
          Годы приблизительные («около»)
        </label>
      </section>

      <section className="space-y-4">
        <CheckList legend="Цвета" name="colors" options={colorLabels} checked={mark?.colors} errors={errors} />
        <CheckList legend="Мотивы" name="motifs" options={MOTIFS} checked={mark?.motifs} errors={errors} />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {text("placement_ru", "Где ставилась", 2)}
        {text("description_ru", "Как выглядит (описание)", 8, "Для индексации — от 300 символов своего текста и хотя бы один источник.")}
        {text("dating_ru", "Как датировать")}
        {text("confusions_ru", "С чем путают")}
        {text("fakes_ru", "Подделки")}
        {text("notes_ru", "Примечания (на сайте)", 3)}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {line("seo_title", "SEO title")}
        {line("seo_description", "SEO description")}
        {line("sort_order", "Порядок на странице фабрики", { inputMode: "numeric" })}
      </section>

      <FormStatus state={state} pending={pending} label={mark ? "Сохранить" : "Создать марку"} />
    </form>
  );
}
