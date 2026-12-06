"use client";

import { useEffect } from "react";
import { readConsent, useConsent } from "@/lib/consent";
import { clearAnalyticsCookies } from "@/lib/analytics-cookies";
import { reloadPage } from "@/lib/reload";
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
 * счётчиках — перезагрузка: следующий документ собирается уже без них. Куки и
 * ключи счётчиков без согласия стираются (`clearAnalyticsCookies`).
 */
export function Analytics({ siteHost }: { siteHost: string }) {
  const consent = useConsent();
  const on =
    consent === "all" &&
    (HAS_YM || HAS_GA) &&
    typeof window !== "undefined" &&
    analyticsAllowed(siteHost, window.location.host);

  useEffect(() => {
    if (on) {
      countersLoaded = true;
      return;
    }
    // Без «Принять все» идентификаторов счётчиков быть не должно: стираем их на
    // каждой загрузке (отзыв в другой вкладке, отзыв до появления чистки) и сразу
    // при отзыве — до перезагрузки. Согласие читаем из хранилища, а не из рендера:
    // при гидратации рендер видит серверный снимок (выбора нет) и стёр бы куки тем,
    // кто разрешил всё. Только на боевом хосте: у другого хоста того же домена (www без
    // редиректа, поддомен) свой localStorage без выбора, а куки с Domain=.reliqua.ru
    // общие — там чистка обнулила бы посетителя, разрешившего всё на боевом.
    if (analyticsAllowed(siteHost, window.location.host) && readConsent() !== "all") {
      clearAnalyticsCookies();
    }
    // «Только необходимые» после «Принять все» (здесь или в другой вкладке)
    // загруженные счётчики не выгрузит — нужна перезагрузка.
    if (countersLoaded) {
      countersLoaded = false;
      reloadPage();
    }
  }, [on, siteHost]);

  if (!on) return null;
  return (
    <>
      {HAS_YM && <YandexMetrica id={YM_ID} />}
      {HAS_GA && <GoogleAnalytics id={GA_ID} />}
    </>
  );
}
