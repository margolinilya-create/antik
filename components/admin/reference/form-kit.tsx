"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionState } from "@/app/(admin)/admin/actions";

// Общие кирпичи форм справочника марок. Конвенции админки (CLAUDE.md §10): не <form action>
// (React 19 сбрасывает форму после action), а onSubmit + startTransition; ошибки — у полей,
// фокус — на первое поле с ошибкой; «Сохранено» — только по ok.

export const inputCls =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500 aria-[invalid=true]:border-red-600";
export const labelCls = "mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500";
export const buttonCls =
  "rounded-md bg-stone-900 px-5 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60";
export const ghostCls = "rounded-md border border-stone-300 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-60";

/** Пометка поля с ошибкой: aria-invalid и ссылка на текст ошибки под полем. */
export const invalidProps = (errors: Record<string, string> | undefined, name: string) =>
  errors?.[name] ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` } : {};

export function Field({
  label,
  name,
  errors,
  hint,
  className,
  children,
}: {
  label: string;
  name?: string;
  errors?: Record<string, string>;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const error = name ? errors?.[name] : undefined;
  return (
    <div className={className}>
      <label className="block">
        <span className={labelCls}>{label}</span>
        {children}
      </label>
      {hint && !error && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Группа флажков с общей ошибкой (цвета, мотивы, «что подтверждает»). */
export function CheckList({
  legend,
  name,
  options,
  checked,
  errors,
}: {
  legend: string;
  name: string;
  options: Record<string, string>;
  checked?: readonly string[];
  errors?: Record<string, string>;
}) {
  const error = errors?.[name];
  return (
    <fieldset {...invalidProps(errors, name)}>
      <legend className={labelCls}>{legend}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {Object.entries(options).map(([value, label]) => (
          <label key={value} className="flex items-center gap-1.5 text-sm text-stone-700">
            <input type="checkbox" name={name} value={value} defaultChecked={checked?.includes(value)} />
            {label}
          </label>
        ))}
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Отправка формы в server action: состояние, флаг «идёт», фокус на ошибке, refresh после ok. */
export function useAdminForm(action: (prev: ActionState, fd: FormData) => Promise<ActionState>) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();

  useEffect(() => {
    const first = state.fieldErrors && Object.keys(state.fieldErrors)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await action({}, fd);
      setState(res);
      if (res.ok) router.refresh();
    });
  }

  return { state, pending, formRef, onSubmit, errors: state.fieldErrors };
}

export function FormStatus({ state, pending, label = "Сохранить" }: { state: ActionState; pending: boolean; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className={buttonCls}>
        {pending ? "Сохранение…" : label}
      </button>
      {state.ok && !pending && (
        <span className="text-sm text-green-700" role="status">
          Сохранено
        </span>
      )}
      {state.error && (
        <span className="text-sm text-red-700" role="alert">
          {state.error}
        </span>
      )}
    </div>
  );
}

/** Кнопка одного действия (опубликовать, убрать связь): ошибка — рядом, после ok — refresh. */
export function ActionButton({
  run,
  children,
  confirmText,
  className = ghostCls,
}: {
  run: () => Promise<ActionState>;
  children: React.ReactNode;
  confirmText?: string;
  className?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() => {
          if (confirmText && !confirm(confirmText)) return;
          setError(null);
          start(async () => {
            const res = await run();
            if (res.error) setError(res.error);
            else router.refresh();
          });
        }}
      >
        {children}
      </button>
      {error && (
        <span className="text-sm text-red-700" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
