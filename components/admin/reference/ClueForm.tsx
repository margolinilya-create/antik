"use client";

import Link from "next/link";
import { deleteClue, saveClue, setClueStatus } from "@/app/(admin)/admin/clues/actions";
import { CONFIDENCE, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import { CLUE_FORM_FIELDS, formKey } from "@/lib/admin/form-key";
import type { AdminClue } from "@/lib/queries/admin-reference";
import { ActionButton, Field, FormStatus, buttonCls, inputCls, invalidProps, useAdminForm } from "./form-kit";

/** Поля датирующей надписи. Статус меняет ClueStatus. */
export function ClueForm({ clue }: { clue?: AdminClue }) {
  const { state, pending, formRef, onSubmit, errors } = useAdminForm(saveClue);
  const line = (name: keyof AdminClue, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label} name={name} errors={errors}>
      <input
        name={name}
        defaultValue={(clue?.[name] as string | number | null) ?? ""}
        className={inputCls}
        {...extra}
        {...invalidProps(errors, name)}
      />
    </Field>
  );
  return (
    <form key={clue ? formKey(clue, CLUE_FORM_FIELDS) : "new"} ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      {clue && <input type="hidden" name="id" value={clue.id} />}
      <section className="grid gap-4 sm:grid-cols-2">
        {line("phrase", "Надпись", { placeholder: "Made in Germany" })}
        {line("slug", "Адрес (slug)", { placeholder: "пусто — из надписи" })}
      </section>
      <section className="grid gap-4 sm:grid-cols-4">
        {line("year_from", "Год от", { inputMode: "numeric" })}
        {line("year_to", "Год до", { inputMode: "numeric" })}
        <Field label="Достоверность" name="confidence" errors={errors}>
          <select name="confidence" defaultValue={clue?.confidence ?? "low"} className={inputCls} {...invalidProps(errors, "confidence")}>
            {Object.entries(CONFIDENCE).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} — {v.hint}
              </option>
            ))}
          </select>
        </Field>
        {line("sort_order", "Порядок", { inputMode: "numeric" })}
      </section>
      <Field
        label="Объяснение"
        name="explanation_ru"
        errors={errors}
        hint="Своими словами, по проверенным фактам; от 300 символов и хотя бы один источник — иначе страница закрыта от поисковиков."
      >
        <textarea
          name="explanation_ru"
          rows={10}
          defaultValue={clue?.explanation_ru ?? ""}
          className={inputCls}
          {...invalidProps(errors, "explanation_ru")}
        />
      </Field>
      <section className="grid gap-4 sm:grid-cols-2">
        {line("seo_title", "SEO title")}
        {line("seo_description", "SEO description")}
      </section>
      <FormStatus state={state} pending={pending} label={clue ? "Сохранить" : "Создать"} />
    </form>
  );
}

export function ClueStatus({ clue, reasons }: { clue: AdminClue; reasons: string[] }) {
  const published = clue.status === "published";
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-700">
        Статус: <strong>{REFERENCE_STATUSES[clue.status]}</strong>
      </p>
      {reasons.length > 0 && (
        <p className={`text-sm ${published ? "text-amber-800" : "text-stone-500"}`}>
          {published ? "На сайте, но закрыта от поисковиков" : "После публикации будет закрыта от поисковиков"}:{" "}
          {reasons.join("; ")}.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {!published && (
          <ActionButton run={() => setClueStatus(clue.id, "published")} className={buttonCls}>
            Проверено и опубликовать
          </ActionButton>
        )}
        {clue.status !== "review" && <ActionButton run={() => setClueStatus(clue.id, "review")}>На проверку</ActionButton>}
        {clue.status !== "draft" && <ActionButton run={() => setClueStatus(clue.id, "draft")}>В черновик</ActionButton>}
        {published && (
          <Link href={`/marki/priznaki/${clue.slug}`} target="_blank" prefetch={false} className="text-sm text-stone-500 hover:text-stone-900">
            Открыть на сайте ↗
          </Link>
        )}
        {!published && (
          <ActionButton
            run={() => deleteClue(clue.id)}
            confirmText="Удалить надпись? Связи с марками и источниками тоже удалятся."
            className="text-sm text-red-600 hover:text-red-800"
          >
            Удалить надпись
          </ActionButton>
        )}
      </div>
    </div>
  );
}
