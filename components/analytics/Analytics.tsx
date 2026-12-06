"use client";

import { useEffect, useRef } from "react";
import { useConsent } from "@/lib/consent";
import { YandexMetrica } from "./YandexMetrica";
import { GoogleAnalytics } from "./GoogleAnalytics";

const YM_ID = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID ?? "";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
const HAS_YM = /^\d+$/.test(YM_ID);
const HAS_GA = /^G-[A-Z0-9]+$/.test(GA_ID);

/** Аналитика — только на боевом хосте (не локально, не на превью). */
export function analyticsAllowed(siteHost: string, locationHost: string): boolean {
  if (/^(localhost|127\.0\.0\.1)(:|$)/.test(siteHost)) return false;
  return siteHost === locationHost;
}

/**
 * Загруженный счётчик из документа не выгрузить: next/script грузит скрипт один
 * раз на документ, а вебвизор Метрики и page_view GA по history API продолжили
 * бы работать при мягкой навигации. Поэтому отзыв согласия — перезагрузка:
 * следующий документ собирается уже без счётчиков.
 */
function reloadPage(): void {
  window.location.reload();
}

export function Analytics({
  siteHost,
  onRevoke = reloadPage,
}: {
  siteHost: string;
  /** Отзыв согласия при уже загруженных счётчиках. По умолчанию — перезагрузка; подменяется в тестах. */
  onRevoke?: () => void;
}) {
  const consent = useConsent();
  const on =
    consent === "all" &&
    (HAS_YM || HAS_GA) &&
    typeof window !== "undefined" &&
    analyticsAllowed(siteHost, window.location.host);

  // Были ли счётчики в этом документе: «Только необходимые» после «Принять все»
  // (здесь или в другой вкладке) их не выгрузит — нужен onRevoke.
  const loaded = useRef(false);
  useEffect(() => {
    if (on) {
      loaded.current = true;
    } else if (loaded.current) {
      loaded.current = false;
      onRevoke();
    }
  }, [on, onRevoke]);

  if (!on) return null;
  return (
    <>
      {HAS_YM && <YandexMetrica id={YM_ID} />}
      {HAS_GA && <GoogleAnalytics id={GA_ID} />}
    </>
  );
}
