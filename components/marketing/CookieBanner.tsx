"use client";

import Link from "next/link";
import { useNeedsConsent, writeConsent } from "@/lib/consent";

/**
 * Баннер согласия на cookie (152-ФЗ). Аналитика (Яндекс Метрика) включается
 * только после «Принять все». На сервере и при гидратации не рендерится —
 * появляется на клиенте, если выбор ещё не сделан.
 */
export function CookieBanner() {
  const show = useNeedsConsent();
  if (!show) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start gap-3 px-5 py-4 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between sm:text-sm">
        <p>
          Мы используем cookie: необходимые — для работы сайта; аналитические
          (Яндекс Метрика и источник перехода, который сохраняется вместе с заявкой) — только с вашего согласия. Подробнее — в{" "}
          <Link
            href="/politika-konfidencialnosti"
            className="text-accent hover:underline"
          >
            Политике конфиденциальности
          </Link>
          .
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => writeConsent("necessary")}
            className="border border-line px-5 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-bg"
          >
            Только необходимые
          </button>
          <button
            type="button"
            onClick={() => writeConsent("all")}
            className="bg-ink px-5 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-bg transition-colors hover:bg-ink/85"
          >
            Принять все
          </button>
        </div>
      </div>
    </div>
  );
}
