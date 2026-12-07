"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  useConsent,
  useConsentSettingsRequest,
  useNeedsConsent,
  writeConsent,
  type Consent,
} from "@/lib/consent";
import { HAS_GA } from "@/components/analytics/Analytics";

const CURRENT: Record<Consent, string> = {
  all: "все cookie, включая аналитические",
  necessary: "только необходимые cookie",
};

/**
 * Баннер согласия на cookie (152-ФЗ). «Принять все» включает Яндекс Метрику с
 * Вебвизором (запись действий на странице), Google Analytics (если задан
 * NEXT_PUBLIC_GA_ID) и first-touch источник перехода в заявках — баннер
 * называет всё это. На сервере и при гидратации не рендерится —
 * появляется на клиенте, если выбор ещё не сделан или посетитель открыл
 * «Настройки cookie» в подвале: тогда баннер показывает текущий выбор, фокус
 * переходит в баннер, а после нового выбора возвращается к кнопке в подвале.
 */
export function CookieBanner() {
  const show = useNeedsConsent();
  const current = useConsent();
  // Номер открытия из подвала: каждое нажатие снова переводит фокус в баннер.
  const request = useConsentSettingsRequest();
  const region = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!request) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && !region.current?.contains(active)) returnTo.current = active;
    region.current?.focus();
  }, [request]);

  if (!show) return null;

  const choose = (c: Consent) => {
    writeConsent(c);
    returnTo.current?.focus();
    returnTo.current = null;
  };

  return (
    <div
      ref={region}
      data-cookie-banner
      role="region"
      aria-label="Настройки cookie"
      tabIndex={-1}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 backdrop-blur focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col items-start gap-3 px-5 py-4 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between sm:text-sm">
        <p>
          Мы используем cookie: необходимые — для работы сайта; аналитические — только с
          вашего согласия: Яндекс Метрика с записью действий на странице (Вебвизор)
          {HAS_GA ? ", Google Analytics" : ""} и источник перехода, который сохраняется вместе
          с заявкой. Подробнее — в{" "}
          <Link
            href="/politika-konfidencialnosti"
            className="text-accent hover:underline"
          >
            Политике конфиденциальности
          </Link>
          .
          {current && (
            <>
              {" "}
              <span className="text-ink">Сейчас разрешены {CURRENT[current]}.</span>
            </>
          )}
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose("necessary")}
            className="border border-line px-5 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-bg"
          >
            Только необходимые
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="bg-ink px-5 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-bg transition-colors hover:bg-ink/85"
          >
            Принять все
          </button>
        </div>
      </div>
    </div>
  );
}
