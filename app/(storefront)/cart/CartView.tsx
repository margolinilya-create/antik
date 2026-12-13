"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "@/lib/cart/store";
import { cartEstimate } from "@/lib/cart/estimate";
import { useMounted } from "@/lib/hooks/useMounted";
import { formatPrice } from "@/lib/format";
import { submitCartInquiry } from "./actions";
import { fieldLabel } from "@/components/item/styles";
import { ConsentCheckbox } from "@/components/marketing/ConsentCheckbox";
import { Honeypot } from "@/components/marketing/Honeypot";
import { useGoalOnSuccess } from "@/lib/analytics";
import { FormSuccess } from "@/components/forms/FormSuccess";
import { FormError, useLeadForm } from "@/components/forms/lead-form";

export function CartView() {
  const items = useCart((s) => s.items);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  // Cart lives in localStorage — render nothing until mounted to avoid mismatch.
  const mounted = useMounted();
  const { state, pending, formProps, field, consent, error } = useLeadForm(submitCartInquiry, "cart");
  useGoalOnSuccess(state.ok, "lead_cart");

  useEffect(() => {
    if (state.ok) clear();
  }, [state.ok, clear]);

  if (!mounted) return null;

  if (state.ok) {
    return (
      <FormSuccess className="border border-accent/40 bg-surface px-4 py-8 text-center">
        <p className="font-medium text-ink">Заявка отправлена</p>
        <p className="mt-1 text-sm text-muted">Мы свяжемся с вами в ближайшее время.</p>
        <Link href="/catalog" className="mt-4 inline-block text-xs uppercase tracking-[0.16em] text-accent link-underline pb-1">
          Вернуться в каталог
        </Link>
      </FormSuccess>
    );
  }

  if (items.length === 0) {
    return (
      <p className="border border-dashed border-line px-4 py-14 text-center text-sm text-muted">
        Вы пока не выбрали предметы.{" "}
        <Link href="/catalog" className="text-accent link-underline pb-0.5">
          Перейти в каталог
        </Link>
      </p>
    );
  }

  // Все цены «по запросу» — строки суммы нет вовсе (ни «0 ₽», ни «Ориентировочно»).
  const estimate = cartEstimate(items);
  const requestsPrice = items.some((i) => i.price_on_request || i.price == null);
  // ym-disable-keys: Метрика не записывает нажатия в полях с ПДн.
  const input =
    "ym-disable-keys w-full border border-line bg-bg px-3 py-2.5 text-base text-ink sm:text-sm placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

  return (
    <div className="space-y-8">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((i) => (
          <li key={i.slug} className="flex items-center gap-3 py-4 sm:gap-4">
            <div className="relative size-16 shrink-0 overflow-hidden bg-white">
              <Image src={i.image || "/placeholder.svg"} alt={i.title} fill sizes="64px" className="object-contain" />
            </div>
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <Link href={`/item/${i.slug}`} className="text-sm font-medium text-ink transition-colors hover:text-accent">
                {i.title}
              </Link>
              <p className="mt-0.5 text-sm text-muted">
                {formatPrice(i.price, i.currency, i.price_on_request)}
              </p>
            </div>
            <button
              onClick={() => remove(i.slug)}
              className="min-h-11 shrink-0 text-xs uppercase tracking-[0.14em] text-faint transition-colors hover:text-accent"
            >
              Убрать
            </button>
          </li>
        ))}
      </ul>

      {estimate && (
        <div className="flex justify-between gap-4 text-sm">
          <span className="eyebrow">
            Ориентировочно
            {estimate.partial && (
              <span className="mt-1 block normal-case tracking-normal text-faint">
                без предметов с ценой по запросу
              </span>
            )}
          </span>
          <span className="text-lg font-light text-ink">{formatPrice(estimate.total, estimate.currency)}</span>
        </div>
      )}

      <form {...formProps} className="ym-hide-content space-y-3 border border-line p-5">
        <input type="hidden" name="snapshot" value={JSON.stringify(items)} />
        <Honeypot id="hp-cart" />
        <h2 className="font-display text-xl">{requestsPrice ? "Запрос стоимости" : "Заявка на приобретение"}</h2>
        <p className="text-sm text-muted">
          Оставьте один удобный контакт: телефон, Telegram или email. {requestsPrice
            ? "Галерея сообщит стоимость выбранных предметов и ответит на вопросы."
            : "Галерея свяжется с вами и уточнит детали покупки."} Онлайн-оплата не требуется.
        </p>
        <div>
          <label htmlFor="cart-name" className={fieldLabel}>Имя *</label>
          <input id="cart-name" {...field("customer_name")} autoComplete="name" required className={input} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cart-phone" className={fieldLabel}>Телефон</label>
            <input id="cart-phone" {...field("phone")} autoComplete="tel" type="tel" placeholder="+7…" className={input} />
          </div>
          <div>
            <label htmlFor="cart-telegram" className={fieldLabel}>Telegram</label>
            <input id="cart-telegram" {...field("telegram")} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="@username" className={input} />
          </div>
        </div>
        <div>
          <label htmlFor="cart-email" className={fieldLabel}>Email</label>
          <input id="cart-email" {...field("email")} autoComplete="email" autoCapitalize="none" spellCheck={false} type="email" className={input} />
        </div>
        <div>
          <label htmlFor="cart-message" className={fieldLabel}>Сообщение</label>
          <textarea id="cart-message" {...field("message_ru")} rows={2} className={input} />
        </div>
        <FormError {...error} />
        <ConsentCheckbox id="cart-consent" {...consent} />
        <button
          type="submit"
          disabled={pending}
          className="gallery-primary w-full disabled:opacity-60"
        >
          {pending ? "Отправка…" : requestsPrice ? "Запросить стоимость" : "Отправить заявку"}
        </button>
      </form>
    </div>
  );
}

