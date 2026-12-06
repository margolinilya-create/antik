"use client";

import { useActionState, useEffect } from "react";
import { requestInfo, type LeadState } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "@/components/marketing/ConsentCheckbox";
import { secondaryLink } from "./styles";
import { useFormToggle } from "./useFormToggle";
import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "./anchors";
import { useGoalOnSuccess } from "@/lib/analytics";

// ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
const input =
  "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function RequestMedia({ slug }: { slug: string }) {
  const { open, setOpen, trigger, cancel } = useFormToggle();
  const [state, action, pending] = useActionState<LeadState, FormData>(requestInfo, {});
  useGoalOnSuccess(state.ok, "lead_media");

  // Ссылка «Запросить фото и отчёт о состоянии» (блок «Состояние») открывает эту форму.
  useEffect(() => {
    const openForm = () => {
      setOpen(true);
      // Переход по якорю после клика сбрасывает фокус, поэтому ставим его ещё раз, когда форма уже на странице.
      window.setTimeout(() => {
        document.querySelector<HTMLInputElement>(`#${REQUEST_MEDIA_ID} input[name="customer_name"]`)?.focus();
      }, 50);
    };
    window.addEventListener(REQUEST_MEDIA_EVENT, openForm);
    return () => window.removeEventListener(REQUEST_MEDIA_EVENT, openForm);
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
      <p id={REQUEST_MEDIA_ID} className="scroll-mt-28 w-full border border-accent/40 bg-surface px-4 py-4 text-center text-sm text-ink">
        Запрос отправлен. Пришлём дополнительные материалы.
      </p>
    );
  }

  return (
    <form id={REQUEST_MEDIA_ID} action={action} className="ym-hide-content scroll-mt-28 w-full space-y-2.5 border border-line p-4">
      <input type="hidden" name="item_slug" value={slug} />
      <p className="eyebrow mb-1">Доп. материалы</p>
      <p className="text-xs leading-relaxed text-muted">
        Пришлём дополнительные фото, видео-обзор и подробный отчёт о состоянии.
      </p>
      <input name="customer_name" required autoFocus placeholder="Имя" aria-label="Имя" className={input} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <input name="phone" type="tel" placeholder="Телефон" aria-label="Телефон" className={input} />
        <input name="telegram" placeholder="Telegram" aria-label="Telegram" className={input} />
      </div>
      <textarea
        name="message_ru"
        rows={2}
        placeholder="Что именно показать? (необязательно)"
        aria-label="Комментарий"
        className={input}
      />
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <ConsentCheckbox id="media-consent" />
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
