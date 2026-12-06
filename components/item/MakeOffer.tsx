"use client";

import { useActionState, useState } from "react";
import { makeOffer, type LeadState } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "@/components/marketing/ConsentCheckbox";
import { useGoalOnSuccess } from "@/lib/analytics";

// ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
const input =
  "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/** Secondary action under «Приобрести» — a quiet link, not a competing button. */
export const secondaryLink =
  "link-underline pb-0.5 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink";

export function MakeOffer({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<LeadState, FormData>(makeOffer, {});
  useGoalOnSuccess(state.ok, "lead_offer");

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={secondaryLink}>
        Предложи свою цену
      </button>
    );
  }

  if (state.ok) {
    return (
      <p className="w-full border border-accent/40 bg-surface px-4 py-4 text-center text-sm text-ink">
        Предложение отправлено. Мы свяжемся с вами.
      </p>
    );
  }

  return (
    <form action={action} className="ym-hide-content w-full space-y-2.5 border border-line p-4">
      <input type="hidden" name="item_slug" value={slug} />
      <p className="eyebrow mb-1">Ваше предложение</p>
      <input name="offer_amount" inputMode="numeric" required placeholder="Сумма, ₽" aria-label="Сумма предложения в рублях" className={input} />
      <input name="customer_name" required placeholder="Имя" aria-label="Имя" className={input} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <input name="phone" type="tel" placeholder="Телефон" aria-label="Телефон" className={input} />
        <input name="telegram" placeholder="Telegram" aria-label="Telegram" className={input} />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <ConsentCheckbox id="offer-consent" />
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
          onClick={() => setOpen(false)}
          className="border border-line px-4 py-3 text-xs uppercase tracking-[0.14em] text-faint hover:text-ink"
        >
          Отмена
        </button>
      </div>
    </form>
  );
}
