"use client";

import { useEffect } from "react";
import { requestInfo } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "@/components/marketing/ConsentCheckbox";
import { Honeypot } from "@/components/marketing/Honeypot";
import { fieldLabel, secondaryLink } from "./styles";
import { useFormToggle } from "./useFormToggle";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { FormError, useLeadForm } from "@/components/forms/lead-form";
import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "./anchors";
import { useGoalOnSuccess } from "@/lib/analytics";

// ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
const input =
  "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function RequestMedia({ slug }: { slug: string }) {
  const { open, setOpen, trigger, cancel } = useFormToggle();
  const { state, pending, formProps, field, consent, errorId } = useLeadForm(requestInfo, "media");
  useGoalOnSuccess(state.ok, "lead_media");

  // Ссылка «Запросить фото и отчёт о состоянии» (блок «Состояние») открывает эту форму.
  useEffect(() => {
    let focusTimer: number | undefined;
    const openForm = () => {
      setOpen(true);
      // Переход по якорю после клика сбрасывает фокус, поэтому ставим его ещё раз, когда форма уже на странице.
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        document.querySelector<HTMLInputElement>(`#${REQUEST_MEDIA_ID} input[name="customer_name"]`)?.focus();
      }, 50);
    };
    window.addEventListener(REQUEST_MEDIA_EVENT, openForm);
    return () => {
      window.removeEventListener(REQUEST_MEDIA_EVENT, openForm);
      // Таймер не должен пережить компонент (и тест: после разбора jsdom document уже нет).
      window.clearTimeout(focusTimer);
    };
  }, [setOpen]);

  if (!open) {
    return (
      <button
        ref={trigger}
        type="button"
        id={REQUEST_MEDIA_ID}
        onClick={() => setOpen(true)}
        className={`${secondaryLink} scroll-mt-28`}
      >
        Запросить фото / видео
      </button>
    );
  }

  if (state.ok) {
    return (
      <FormSuccess id={REQUEST_MEDIA_ID}>Запрос отправлен. Пришлём дополнительные материалы.</FormSuccess>
    );
  }

  return (
    <form id={REQUEST_MEDIA_ID} {...formProps} className="ym-hide-content scroll-mt-28 w-full space-y-2.5 border border-line p-4">
      <input type="hidden" name="item_slug" value={slug} />
      <Honeypot id="hp-media" />
      <p className="eyebrow mb-1">Доп. материалы</p>
      <p className="text-xs leading-relaxed text-muted">
        Пришлём дополнительные фото, видео-обзор и подробный отчёт о состоянии.
      </p>
      <div>
        <label htmlFor="media-name" className={fieldLabel}>Имя *</label>
        <input id="media-name" {...field("customer_name")} autoComplete="name" required autoFocus className={input} />
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div>
          <label htmlFor="media-phone" className={fieldLabel}>Телефон</label>
          <input id="media-phone" {...field("phone")} autoComplete="tel" type="tel" placeholder="+7…" className={input} />
        </div>
        <div>
          <label htmlFor="media-telegram" className={fieldLabel}>Telegram</label>
          <input id="media-telegram" {...field("telegram")} placeholder="@username" className={input} />
        </div>
      </div>
      <div>
        <label htmlFor="media-message" className={fieldLabel}>Комментарий</label>
        <textarea
          id="media-message"
          {...field("message_ru")}
          rows={2}
          placeholder="Что именно показать? (необязательно)"
          className={input}
        />
      </div>
      <FormError id={errorId} message={state.error} />
      <ConsentCheckbox id="media-consent" {...consent} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-bg transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {pending ? "Отправка…" : "Отправить запрос"}
        </button>
        <button
          type="button"
          onClick={cancel}
          className="border border-line px-4 py-3 text-xs uppercase tracking-[0.14em] text-faint hover:text-ink"
        >
          Отмена
        </button>
      </div>
    </form>
  );
}
