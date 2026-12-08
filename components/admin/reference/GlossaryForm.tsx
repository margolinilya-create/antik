"use client";

import Link from "next/link";
import { deleteGlossaryTerm, saveGlossaryTerm, setGlossaryStatus } from "@/app/(admin)/admin/glossary/actions";
import { REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { GLOSSARY_FORM_FIELDS, formKey } from "@/lib/admin/form-key";
import type { AdminGlossaryTerm, TaxonomyOption } from "@/lib/queries/admin-reference";
import { ActionButton, Field, FormStatus, buttonCls, inputCls, invalidProps, useAdminForm } from "./form-kit";

/** Поля термина словаря. Статус меняет GlossaryStatus. */
export function GlossaryForm({
  term,
  materials,
  techniques,
}: {
  term?: AdminGlossaryTerm;
  materials: TaxonomyOption[];
  techniques: TaxonomyOption[];
}) {
  const { state, pending, formRef, onSubmit, errors } = useAdminForm(saveGlossaryTerm);
  const line = (name: keyof AdminGlossaryTerm, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label} name={name} errors={errors}>
      <input
        name={name}
        defaultValue={(term?.[name] as string | number | null) ?? ""}
        className={inputCls}
        {...extra}
        {...invalidProps(errors, name)}
      />
    </Field>
  );
  const select = (name: "material_id" | "technique_id", label: string, options: TaxonomyOption[]) => (
    <Field label={label} name={name} errors={errors}>
      <select name={name} defaultValue={term?.[name] ?? ""} className={inputCls} {...invalidProps(errors, name)}>
        <option value="">— нет —</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name_ru}
          </option>
        ))}
      </select>
    </Field>
  );
  return (
    <form key={term ? formKey(term, GLOSSARY_FORM_FIELDS) : "new"} ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      {term && <input type="hidden" name="id" value={term.id} />}
      <section className="grid gap-4 sm:grid-cols-3">
        {line("term_ru", "Термин", { placeholder: "Бисквит" })}
        {line("term_original", "Оригинальное название", { placeholder: "biscuit" })}
        {line("slug", "Адрес (slug)", { placeholder: "пусто — из термина" })}
      </section>
      <Field label="Краткое определение" name="short_def_ru" errors={errors} hint="Одно предложение, до 300 символов: показывается в списке и в начале страницы.">
        <textarea
          name="short_def_ru"
          rows={2}
          defaultValue={term?.short_def_ru ?? ""}
          className={inputCls}
          {...invalidProps(errors, "short_def_ru")}
        />
      </Field>
      <Field
        label="Текст"
        name="body_ru"
        errors={errors}
        hint="Своими словами, по проверенным фактам; от 300 символов и хотя бы один источник — иначе страница закрыта от поисковиков."
      >
        <textarea name="body_ru" rows={12} defaultValue={term?.body_ru ?? ""} className={inputCls} {...invalidProps(errors, "body_ru")} />
      </Field>
      <section className="grid gap-4 sm:grid-cols-3">
        {select("material_id", "Материал каталога", materials)}
        {select("technique_id", "Техника каталога", techniques)}
        {line("sort_order", "Порядок", { inputMode: "numeric" })}
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {line("seo_title", "SEO title")}
        {line("seo_description", "SEO description")}
      </section>
      <FormStatus state={state} pending={pending} label={term ? "Сохранить" : "Создать"} />
    </form>
  );
}

export function GlossaryStatus({ term, reasons }: { term: AdminGlossaryTerm; reasons: string[] }) {
  const published = term.status === "published";
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-700">
        Статус: <strong>{REFERENCE_STATUSES[term.status]}</strong>
      </p>
      {reasons.length > 0 && (
        <p className={`text-sm ${published ? "text-amber-800" : "text-stone-600"}`}>
          {published ? "На сайте, но закрыт от поисковиков" : "После публикации будет закрыт от поисковиков"}:{" "}
          {reasons.join("; ")}.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {!published && (
          <ActionButton run={() => setGlossaryStatus(term.id, "published")} className={buttonCls}>
            Проверено и опубликовать
          </ActionButton>
        )}
        {term.status !== "review" && <ActionButton run={() => setGlossaryStatus(term.id, "review")}>На проверку</ActionButton>}
        {term.status !== "draft" && <ActionButton run={() => setGlossaryStatus(term.id, "draft")}>В черновик</ActionButton>}
        {published && (
          <Link href={`/slovar/${term.slug}`} target="_blank" prefetch={false} className="text-sm text-stone-600 hover:text-stone-900">
            Открыть на сайте ↗
          </Link>
        )}
        {!published && (
          <ActionButton
            run={() => deleteGlossaryTerm(term.id)}
            confirmText="Удалить термин? Его связи с источниками тоже удалятся."
            className="text-sm text-red-700 hover:text-red-800"
          >
            Удалить термин
          </ActionButton>
        )}
      </div>
    </div>
  );
}
