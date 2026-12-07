"use client";

import { useEffect } from "react";
import { createSource, deleteSource, updateSource } from "@/app/(admin)/admin/sources/actions";
import { SOURCE_KINDS, SOURCE_RELIABILITY } from "@/lib/reference/vocab";
import type { AdminSource } from "@/lib/queries/admin-reference";
import { ActionButton, Field, FormStatus, inputCls, invalidProps, useAdminForm } from "./form-kit";

/**
 * Источник справочника: без `source` — форма «новый источник» (после успеха очищается),
 * с `source` — правка и удаление. Родитель задаёт key из строки: после сохранения форма
 * монтируется заново из сохранённого (CLAUDE.md §10).
 */
export function SourceEditor({ source }: { source?: AdminSource }) {
  const { state, pending, formRef, onSubmit, errors } = useAdminForm(source ? updateSource : createSource);
  useEffect(() => {
    if (state.ok && !source) formRef.current?.reset();
  }, [state, source, formRef]);

  const line = (name: keyof AdminSource, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label} name={name} errors={errors}>
      <input
        name={name}
        defaultValue={(source?.[name] as string | number | null) ?? ""}
        className={inputCls}
        {...extra}
        {...invalidProps(errors, name)}
      />
    </Field>
  );
  const select = (name: "kind" | "reliability", label: string, options: Record<string, string>, fallback: string) => (
    <Field label={label} name={name} errors={errors}>
      <select name={name} defaultValue={source?.[name] ?? fallback} className={inputCls} {...invalidProps(errors, name)}>
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-4">
      {source && <input type="hidden" name="id" value={source.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {line("title", "Название")}
        {line("author", "Автор")}
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {line("year", "Год", { inputMode: "numeric" })}
        {line("publisher", "Издатель / музей")}
        {select("kind", "Вид", SOURCE_KINDS, "web")}
        {select("reliability", "Надёжность", SOURCE_RELIABILITY, "secondary")}
      </div>
      {line("url", "Ссылка", { type: "url", placeholder: "https://…" })}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormStatus state={state} pending={pending} label={source ? "Сохранить" : "Добавить источник"} />
        {source && (
          <ActionButton
            run={() => deleteSource(source.id)}
            confirmText="Удалить источник? Это необратимо."
            className="text-sm text-red-600 hover:text-red-800"
          >
            Удалить
          </ActionButton>
        )}
      </div>
    </form>
  );
}
