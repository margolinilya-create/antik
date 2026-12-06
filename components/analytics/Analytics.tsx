"use client";

import { useEffect } from "react";
import { useConsent } from "@/lib/consent";
import { reloadPage } from "@/lib/reload";
import { clearAnalyticsStorage } from "@/lib/analytics-cookies";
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
 * Загружены ли счётчики в этом документе. Флаг модуля, а не компонента: скрипты
 * живут в документе, а Analytics может размонтироваться и смонтироваться в нём
 * же (корневые not-found и error, переход в админку и обратно).
 */
let countersLoaded = false;

/**
 * Загруженный счётчик из документа не выгрузить: next/script грузит скрипт один
 * раз на документ, а вебвизор Метрики и page_view GA по history API продолжили
 * бы работать при мягкой навигации. Поэтому отзыв согласия при загруженных
 * счётчиках — перезагрузка: следующий документ собирается уже без них.
 */
export function Analytics({ siteHost }: { siteHost: string }) {
  const consent = useConsent();
  const on =
    consent === "all" &&
    (HAS_YM || HAS_GA) &&
    typeof window !== "undefined" &&
    analyticsAllowed(siteHost, window.location.host);

  // «Только необходимые» — без следов счётчиков: их куки и ключи хранилища
  // удаляются сразу и при каждой загрузке (счётчик мог дописать их до перезагрузки).
  useEffect(() => {
    if (consent === "necessary") clearAnalyticsStorage();
  }, [consent]);

  // «Только необходимые» после «Принять все» (здесь или в другой вкладке)
  // загруженные счётчики не выгрузит — нужна перезагрузка.
  useEffect(() => {
    if (on) {
      countersLoaded = true;
    } else if (countersLoaded) {
      countersLoaded = false;
      reloadPage();
    }
  }, [on]);

  if (!on) return null;
  return (
    <>
      {HAS_YM && <YandexMetrica id={YM_ID} />}
      {HAS_GA && <GoogleAnalytics id={GA_ID} />}
    </>
  );
}
