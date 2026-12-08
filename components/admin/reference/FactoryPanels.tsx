"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addFactoryRelation,
  removeFactoryRelation,
  saveFactoryHistory,
  saveFactoryReference,
} from "@/app/(admin)/admin/factories/actions";
import { COUNTRIES } from "@/lib/reference/countries";
import { FACTORY_FORM_FIELDS, formKey } from "@/lib/admin/form-key";
import { MAKER_KINDS, MAKER_RELATIONS, REFERENCE_STATUSES } from "@/lib/reference/vocab";
import type { AdminFactory, FactoryOption } from "@/lib/queries/admin-reference";
import type { ActionState } from "@/app/(admin)/admin/actions";
import { ActionButton, Field, FormStatus, buttonCls, inputCls, invalidProps, useAdminForm } from "./form-kit";

/** Справочные поля фабрики: вид, оригинальное имя, страна, город, годы, «в галерее», статус. */
export function FactoryForm({ factory }: { factory: AdminFactory }) {
  const { state, pending, formRef, onSubmit, errors } = useAdminForm(saveFactoryReference);
  const line = (name: keyof AdminFactory, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label} name={name} errors={errors}>
      <input
        name={name}
        defaultValue={(factory[name] as string | number | null) ?? ""}
        className={inputCls}
        {...extra}
        {...invalidProps(errors, name)}
      />
    </Field>
  );
  const select = (name: "kind" | "reference_status" | "country_code", label: string, options: [string, string][], empty?: string) => (
    <Field label={label} name={name} errors={errors}>
      <select name={name} defaultValue={factory[name] ?? ""} className={inputCls} {...invalidProps(errors, name)}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </Field>
  );
  return (
    <form
      key={formKey(factory, FACTORY_FORM_FIELDS)}
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="space-y-5"
    >
      <input type="hidden" name="id" value={factory.id} />
      <div className="grid gap-4 sm:grid-cols-3">
        {select("kind", "Вид", Object.entries(MAKER_KINDS))}
        {line("name_original", "Название в оригинале", { placeholder: "Königliche Porzellan-Manufaktur" })}
        {select("reference_status", "Статус справочника", Object.entries(REFERENCE_STATUSES))}
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {select("country_code", "Страна", COUNTRIES.map((c) => [c.code, c.name_ru]), "—")}
        {line("city", "Город")}
        {line("active_from", "Работала с", { inputMode: "numeric" })}
        {line("active_to", "по", { inputMode: "numeric", placeholder: "пусто — работает" })}
      </div>
      <label className="flex items-start gap-2 text-sm text-stone-700">
        <input type="checkbox" name="show_in_store" defaultChecked={factory.show_in_store} className="mt-0.5" />
        <span>
          Показывать в галерее: страница бренда <code>/maker/{factory.slug}</code> и список брендов. Без флажка адрес бренда
          ведёт в справочник.
        </span>
      </label>
      <FormStatus state={state} pending={pending} />
    </form>
  );
}

/** История фабрики — текст с синтаксисом RichText («## Заголовок», списки, ссылки). */
export function FactoryHistory({ factory }: { factory: AdminFactory }) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  const errors = state.fieldErrors;
  return (
    <form
      key={factory.history ?? ""}
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const body = String(new FormData(e.currentTarget).get("body_ru") ?? "");
        start(async () => {
          const res = await saveFactoryHistory(factory.id, body);
          setState(res);
          if (res.ok) router.refresh();
        });
      }}
    >
      <Field
        label="История"
        name="body_ru"
        errors={errors}
        hint="Своими словами, по проверенным фактам. «## Заголовок» — раздел; пустое поле убирает историю со страницы."
      >
        <textarea
          name="body_ru"
          rows={14}
          defaultValue={factory.history ?? ""}
          placeholder={"## Основание\nАбзац…\n\n## Владельцы\nАбзац…"}
          className={inputCls}
          {...invalidProps(errors, "body_ru")}
        />
      </Field>
      <FormStatus state={state} pending={pending} />
    </form>
  );
}

/** Владельцы, переименования, преемники: «Эта фабрика <связь> <другая фабрика>, <год>». */
export function FactoryRelations({ factory, options }: { factory: AdminFactory; options: FactoryOption[] }) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [formKey, setFormKey] = useState(0);
  const [pending, start] = useTransition();
  const errors = state.fieldErrors;
  const others = options.filter((o) => o.id !== factory.id);
  return (
    <div className="space-y-4">
      {factory.relations.length === 0 ? (
        <p className="text-sm text-stone-500">Связей нет.</p>
      ) : (
        <ul className="divide-y divide-stone-100 text-sm">
          {factory.relations.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {factory.name_ru} {MAKER_RELATIONS[r.relation] ?? r.relation} <strong>{r.to?.name_ru ?? "—"}</strong>
                {r.year && <span className="text-stone-500">, {r.year}</span>}
                {r.note_ru && <span className="text-stone-500"> — {r.note_ru}</span>}
              </span>
              <ActionButton run={() => removeFactoryRelation(r.id)} className="text-sm text-red-600 hover:text-red-800">
                Убрать
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
      <form
        key={formKey}
        noValidate
        className="grid gap-3 sm:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          start(async () => {
            const res = await addFactoryRelation(factory.id, {
              relation: String(fd.get("relation") ?? ""),
              to_maker_id: String(fd.get("to_maker_id") ?? ""),
              year: String(fd.get("year") ?? ""),
              note_ru: String(fd.get("note_ru") ?? ""),
            });
            setState(res);
            if (res.ok) {
              setFormKey((k) => k + 1);
              router.refresh();
            }
          });
        }}
      >
        <Field label="Связь" name="relation" errors={errors}>
          <select name="relation" defaultValue="successor" className={inputCls} {...invalidProps(errors, "relation")}>
            {Object.entries(MAKER_RELATIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Другая фабрика" name="to_maker_id" errors={errors}>
          <select name="to_maker_id" defaultValue="" className={inputCls} {...invalidProps(errors, "to_maker_id")}>
            <option value="">—</option>
            {others.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name_ru}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Год" name="year" errors={errors}>
          <input name="year" inputMode="numeric" className={inputCls} {...invalidProps(errors, "year")} />
        </Field>
        <Field label="Примечание" name="note_ru" errors={errors}>
          <input name="note_ru" className={inputCls} {...invalidProps(errors, "note_ru")} />
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-4">
          <button type="submit" disabled={pending} className={buttonCls}>
            {pending ? "Сохранение…" : "Добавить связь"}
          </button>
          {state.error && (
            <span className="text-sm text-red-700" role="alert">
              {state.error}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
