"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { LEAD_LIMITS, type LeadField, type LeadState, type LeadTextField } from "@/lib/lead-form";
import { useGoalOnSuccess, type Goal } from "@/lib/analytics";
import { attachCurrentVisit } from "@/lib/current-visit";
import { isHoneypotFilled } from "@/lib/honeypot";

type LeadAction = (prev: LeadState, formData: FormData) => Promise<LeadState>;
type FormGoal = Extract<Goal, `lead_${string}` | "subscribe">;

const MAX_LENGTH: Partial<Record<LeadTextField, number>> = { ...LEAD_LIMITS, offer_amount: 30 };

/**
 * Общая механика публичных форм заявок и подписки (CLAUDE.md §9):
 *
 * - **Ввод не пропадает (B-01).** React 19 после действия `<form action>` вызывает `form.reset()`, и
 *   неуправляемые поля пустели после любой ошибки сервера. С JS форма отправляется из `onSubmit`
 *   (`preventDefault` + `startTransition`): сброса нет вовсе, введённое и флажок согласия на месте.
 *   `action` остаётся для работы без JS: тогда страница приходит заново, а поля берут введённое из
 *   ответа (`state.values` → `defaultValue` / `defaultChecked`). С JS эхо не применяется: React записал
 *   бы `defaultValue` в атрибут `value` (и текст textarea) — новые изменения DOM с ПДн, которые видит
 *   Вебвизор Метрики; с JS введённое и так на месте и живёт только в свойстве `.value`.
 * - **Ошибка привязана к полю (B-04, B-05).** Текст — `role="alert"` с id; поле из `state.field` —
 *   `aria-invalid` и `aria-describedby` на этот текст. Узел ошибки пересоздаётся на каждый ответ
 *   сервера: та же ошибка второй раз тоже будет прочитана, а до ответа прежняя не повторяется.
 * - **Лимиты** полей с ПДн — `maxLength`, те же, что у схемы на сервере.
 */
export function useLeadForm(action: LeadAction, formId: string, goal: FormGoal) {
  const [state, formAction, pending] = useActionState<LeadState, FormData>(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const errorId = `${formId}-error`;
  // Сервер намеренно одинаково отвечает на успех и на заполненную ловушку.
  // В памяти остаётся только признак последней отправки. До onSubmit он неизвестен.
  const [eligible, setEligible] = useState<boolean>();
  const echo = eligible === undefined ? state.values : undefined;
  useGoalOnSuccess(eligible && state.ok, goal);
  // Номер ответа сервера: каждый ответ действия — новый объект состояния. Узел ошибки пересоздаётся
  // по ответу, а не по нажатию: иначе на второй отправке прежняя ошибка озвучивалась бы ещё до
  // ответа, а ответ с тем же текстом — нет (п. 15).
  const [seen, setSeen] = useState(state);
  const [reply, setReply] = useState(0);
  if (seen !== state) {
    setSeen(state);
    setReply((n) => n + 1);
  }

  // A new server response focuses its field; no reset or DOM echo of personal data.
  useEffect(() => {
    if (!state.error || !state.field) return;
    const target = formRef.current?.elements.namedItem(state.field);
    if (target instanceof HTMLElement) target.focus();
  }, [state]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (goal === "lead_cart") attachCurrentVisit(formData);
    setEligible(!isHoneypotFilled(formData));
    startTransition(() => formAction(formData));
  };

  const invalid = (name: LeadField) =>
    state.error && state.field === name
      ? { "aria-invalid": true as const, "aria-describedby": errorId }
      : {};

  /** Свойства текстового поля: имя, введённое после ошибки, лимит и связь с ошибкой. */
  const field = (name: LeadTextField) => ({
    name,
    defaultValue: echo?.[name],
    maxLength: MAX_LENGTH[name],
    ...invalid(name),
  });

  /** Свойства флажка согласия (`ConsentCheckbox`). */
  const consent = {
    defaultChecked: echo?.consent,
    invalid: Boolean(state.error && state.field === "consent"),
    describedBy: errorId,
  };

  /** Свойства `FormError`: id для `aria-describedby`, текст и номер ответа (новый узел на каждый). */
  const error = { id: errorId, message: state.error, reply };

  return { state, pending, formProps: { ref: formRef, action: formAction, onSubmit }, field, consent, errorId, error };
}

/**
 * Ошибка формы: `role="alert"`, id — для `aria-describedby` поля с ошибкой. `reply` — ключ узла: на
 * каждый ответ сервера узел новый, и та же ошибка снова озвучивается (иначе alert с прежним текстом
 * молчит); пока ответа нет, прежний узел не трогается.
 */
export function FormError({ id, message, reply = 0 }: { id: string; message?: string; reply?: number }) {
  if (!message) return null;
  return (
    <p key={reply} id={id} role="alert" className="text-sm text-red-700">
      {message}
    </p>
  );
}

