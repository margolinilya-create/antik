"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SUPPORTS } from "@/lib/reference/vocab";
import type { AdminSourceLink, SourceOption } from "@/lib/queries/admin-reference";
import type { ActionState } from "@/app/(admin)/admin/actions";
import { ActionButton, CheckList, Field, ghostCls, inputCls, invalidProps } from "./form-kit";

/**
 * Источники записи справочника (марки, надписи, фабрики): список и форма «добавить».
 * Действия — server actions, переданные пропсами: add(ownerId, input), remove(ownerId, sourceId).
 */
export function SourceLinks({
  ownerId,
  links,
  options,
  add,
  remove,
}: {
  ownerId: string;
  links: AdminSourceLink[];
  options: SourceOption[];
  add: (ownerId: string, input: unknown) => Promise<ActionState>;
  remove: (ownerId: string, sourceId: string) => Promise<ActionState>;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({});
  const [formKey, setFormKey] = useState(0);
  const [pending, start] = useTransition();
  const free = options.filter((o) => !links.some((l) => l.source_id === o.id));
  const errors = state.fieldErrors;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await add(ownerId, {
        source_id: String(fd.get("source_id") ?? ""),
        locator: String(fd.get("locator") ?? ""),
        supports: fd.getAll("supports").map(String),
      });
      setState(res);
      if (res.ok) {
        setFormKey((k) => k + 1);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      {links.length === 0 ? (
        <p className="text-sm text-stone-500">Источников нет — запись не будет индексироваться.</p>
      ) : (
        <ul className="divide-y divide-stone-100 text-sm">
          {links.map((l) => (
            <li key={l.source_id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="font-medium">{l.title}</span>
                {l.author && <span className="text-stone-500"> · {l.author}</span>}
                {l.year && <span className="text-stone-500"> · {l.year}</span>}
                {l.locator && <span className="text-stone-500"> · {l.locator}</span>}
                {l.supports.length > 0 && (
                  <span className="text-stone-500"> — подтверждает: {l.supports.map((s) => SUPPORTS[s] ?? s).join(", ")}</span>
                )}
              </span>
              <ActionButton run={() => remove(ownerId, l.source_id)} confirmText="Убрать источник?">
                Убрать
              </ActionButton>
            </li>
          ))}
        </ul>
      )}

      {free.length === 0 ? (
        <p className="text-sm text-stone-500">
          Все источники уже добавлены. Новый — в разделе{" "}
          <Link href="/admin/sources" className="underline">
            «Источники»
          </Link>
          .
        </p>
      ) : (
        <form key={formKey} onSubmit={onSubmit} noValidate className="grid gap-3 rounded-md border border-stone-200 p-3 sm:grid-cols-2">
          <Field label="Источник" name="source_id" errors={errors}>
            <select name="source_id" defaultValue="" className={inputCls} {...invalidProps(errors, "source_id")}>
              <option value="">—</option>
              {free.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                  {o.author ? ` · ${o.author}` : ""}
                  {o.year ? ` · ${o.year}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Место в источнике" name="locator" errors={errors}>
            <input name="locator" placeholder="с. 112, № 345, раздел…" className={inputCls} {...invalidProps(errors, "locator")} />
          </Field>
          <div className="sm:col-span-2">
            <CheckList legend="Что подтверждает" name="supports" options={SUPPORTS} errors={errors} />
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={pending} className={ghostCls}>
              {pending ? "Добавление…" : "+ Добавить источник"}
            </button>
            {state.error && (
              <span className="text-sm text-red-700" role="alert">
                {state.error}
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
