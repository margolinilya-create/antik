"use client";

import { makeOffer } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "@/components/marketing/ConsentCheckbox";
import { Honeypot } from "@/components/marketing/Honeypot";
import { useGoalOnSuccess } from "@/lib/analytics";
import { fieldLabel, secondaryLink } from "./styles";
import { useFormToggle } from "./useFormToggle";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { FormError, useLeadForm } from "@/components/forms/lead-form";

// ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
const input =
  "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function MakeOffer({ slug }: { slug: string }) {
  const { open, setOpen, trigger, cancel } = useFormToggle();
  const { state, pending, formProps, field, consent, errorId } = useLeadForm(makeOffer, "offer");
  useGoalOnSuccess(state.ok, "lead_offer");

  if (!open) {
    return (
      <button ref={trigger} type="button" onClick={() => setOpen(true)} className={secondaryLink}>
        Предложи свою цену
      </button>
    );
  }

  if (state.ok) {
    return (
      <FormSuccess>Предложение отправлено. Мы свяжемся с вами.</FormSuccess>
    );
  }

  return (
    <form {...formProps} className="ym-hide-content w-full space-y-2.5 border border-line p-4">
      <input type="hidden" name="item_slug" value={slug} />
      <Honeypot id="hp-offer" />
      <p className="eyebrow mb-1">Ваше предложение</p>
      <div>
        <label htmlFor="offer-amount" className={fieldLabel}>Сумма, ₽ *</label>
        <input id="offer-amount" {...field("offer_amount")} inputMode="numeric" required autoFocus className={input} />
      </div>
      <div>
        <label htmlFor="offer-name" className={fieldLabel}>Имя *</label>
        <input id="offer-name" {...field("customer_name")} autoComplete="name" required className={input} />
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div>
          <label htmlFor="offer-phone" className={fieldLabel}>Телефон</label>
          <input id="offer-phone" {...field("phone")} autoComplete="tel" type="tel" placeholder="+7…" className={input} />
        </div>
        <div>
          <label htmlFor="offer-telegram" className={fieldLabel}>Telegram</label>
          <input id="offer-telegram" {...field("telegram")} placeholder="@username" className={input} />
        </div>
      </div>
      <FormError id={errorId} message={state.error} />
      <ConsentCheckbox id="offer-consent" {...consent} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-bg transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {pending ? "Отправка…" : "Отправить"}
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
