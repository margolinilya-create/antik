"use client";

import { waitlistRequest } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "@/components/marketing/ConsentCheckbox";
import { Honeypot } from "@/components/marketing/Honeypot";
import { fieldLabel, secondaryLink } from "./styles";
import { useFormToggle } from "./useFormToggle";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { FormError, useLeadForm } from "@/components/forms/lead-form";
import { useGoalOnSuccess } from "@/lib/analytics";

// ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
const input =
  "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function WaitlistForm({ itemSlug }: { itemSlug: string }) {
  const { open, setOpen, trigger, cancel } = useFormToggle();
  const { state, pending, formProps, field, consent, errorId } = useLeadForm(waitlistRequest, "waitlist");
  useGoalOnSuccess(state.ok, "lead_waitlist");

  if (!open) {
    return (
      <button ref={trigger} type="button" onClick={() => setOpen(true)} className={secondaryLink}>
        Сообщить, если освободится
      </button>
    );
  }

  if (state.ok) {
    return (
      <FormSuccess>Спасибо! Сообщим, если предмет освободится.</FormSuccess>
    );
  }

  return (
    <form {...formProps} className="ym-hide-content w-full space-y-2.5 border border-line p-4">
      <input type="hidden" name="item_slug" value={itemSlug} />
      <Honeypot id="hp-waitlist" />
      <p className="eyebrow mb-1">Лист ожидания</p>
      <p className="text-xs leading-relaxed text-muted">
        Предмет сейчас в резерве. Оставьте контакт — сообщим, если он освободится.
      </p>
      <div>
        <label htmlFor="wait-name" className={fieldLabel}>Имя *</label>
        <input id="wait-name" {...field("customer_name")} autoComplete="name" required autoFocus className={input} />
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div>
          <label htmlFor="wait-phone" className={fieldLabel}>Телефон</label>
          <input id="wait-phone" {...field("phone")} autoComplete="tel" type="tel" placeholder="+7…" className={input} />
        </div>
        <div>
          <label htmlFor="wait-telegram" className={fieldLabel}>Telegram</label>
          <input id="wait-telegram" {...field("telegram")} placeholder="@username" className={input} />
        </div>
      </div>
      <div>
        <label htmlFor="wait-message" className={fieldLabel}>Комментарий</label>
        <textarea id="wait-message" {...field("message_ru")} rows={2} placeholder="Необязательно" className={input} />
      </div>
      <FormError id={errorId} message={state.error} />
      <ConsentCheckbox id="waitlist-consent" {...consent} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-bg transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {pending ? "Отправка…" : "Сообщить мне"}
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
