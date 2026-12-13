"use client";

import { sellRequest } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "./ConsentCheckbox";
import { Honeypot } from "./Honeypot";
import { useGoalOnSuccess } from "@/lib/analytics";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { FormError, useLeadForm } from "@/components/forms/lead-form";

// ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
const input =
  "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-base text-ink sm:text-sm placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";
const lbl = "mb-1.5 block text-[0.7rem] uppercase tracking-[0.14em] text-faint";

export function SellForm() {
  const { state, pending, formProps, field, consent, error } = useLeadForm(sellRequest, "sell");
  useGoalOnSuccess(state.ok, "lead_sell");

  if (state.ok) {
    return (
      <FormSuccess className="border border-accent/40 bg-surface px-4 py-8 text-center">
        <p className="font-medium text-ink">Заявка отправлена</p>
        <p className="mt-1 text-sm text-muted">
          Мы изучим предмет и свяжемся с вами с оценкой.
        </p>
      </FormSuccess>
    );
  }

  return (
    <form {...formProps} className="ym-hide-content space-y-4">
      <Honeypot id="hp-sell" />
      <p className="text-sm leading-relaxed text-muted">Оставьте один удобный контакт: телефон, Telegram или email.</p>
      <div>
        <label htmlFor="sell-name" className={lbl}>Имя *</label>
        <input id="sell-name" {...field("customer_name")} autoComplete="name" required className={input} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sell-phone" className={lbl}>Телефон</label>
          <input id="sell-phone" {...field("phone")} autoComplete="tel" type="tel" className={input} placeholder="+7…" />
        </div>
        <div>
          <label htmlFor="sell-telegram" className={lbl}>Telegram</label>
          <input id="sell-telegram" {...field("telegram")} autoComplete="off" autoCapitalize="none" spellCheck={false} className={input} placeholder="@username" />
        </div>
      </div>
      <div>
        <label htmlFor="sell-email" className={lbl}>Email</label>
        <input id="sell-email" {...field("email")} autoComplete="email" autoCapitalize="none" spellCheck={false} type="email" className={input} />
      </div>
      <div>
        <label htmlFor="sell-message" className={lbl}>Что продаёте</label>
        <textarea
          id="sell-message"
          {...field("message_ru")}
          rows={4}
          className={input}
          placeholder="Что это, эпоха, состояние, клейма…"
        />
        <p className="mt-2 text-xs leading-relaxed text-muted">Если есть фотографии, добавьте ссылку на них в описание.</p>
      </div>
      <FormError {...error} />
      <ConsentCheckbox id="sell-consent" {...consent} />
      <button
        type="submit"
        disabled={pending}
        className="w-full bg-ink px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-bg transition-colors hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Отправка…" : "Отправить на оценку"}
      </button>
      <p className="text-xs text-faint">
        Оценка бесплатна и ни к чему не обязывает.
      </p>
    </form>
  );
}

