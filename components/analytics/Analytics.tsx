"use client";

import { useEffect, useState } from "react";
import { metricaEntryTags } from "@/lib/attribution";
import { readConsent, useConsent } from "@/lib/consent";
import { reloadPage } from "@/lib/reload";
import { clearAnalyticsStorage } from "@/lib/analytics-cookies";
import { YandexMetrica } from "./YandexMetrica";
import { GoogleAnalytics } from "./GoogleAnalytics";

const YM_ID = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID ?? "";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
const HAS_YM = /^\d+$/.test(YM_ID);
/** GA подключён (баннер называет его, только если так). */
export const HAS_GA = /^G-[A-Z0-9]+$/.test(GA_ID);

/**
 * Аналитика — только на собственном домене сайта: не локально, не на превью и
 * не на *.vercel.app, даже боевом (до привязки домена хост сайта —
 * VERCEL_PROJECT_PRODUCTION_URL; тот же признак, что у noindex для копий).
 */
export function analyticsAllowed(siteHost: string, locationHost: string): boolean {
  // Выключатель владельца: «NEXT_PUBLIC_ANALYTICS_OFF=1» выключает Метрику, GA и источник визита
  // везде. Снят 2026-12-07, когда политика конфиденциальности описала аналитику (CLAUDE.md §11).
  if (process.env.NEXT_PUBLIC_ANALYTICS_OFF === "1") return false;
  const hostname = siteHost.replace(/:\d+$/, "");
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".vercel.app")) return false;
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
  // В памяти этой вкладки до решения. Возвращение по другой ссылке не
  // переносит прошлую рекламу. Отклонённое согласие сбрасывает снимок.
  const [entry, setEntry] = useState(() => {
    if (!HAS_YM || typeof window === "undefined" || readConsent() !== null ||
        !analyticsAllowed(siteHost, window.location.host)) return null;
    return { tags: metricaEntryTags(new URL(window.location.href)), at: Date.now() };
  });
  if (entry && consent === "necessary") setEntry(null);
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
      {HAS_YM && <YandexMetrica id={YM_ID} entry={entry} />}
      {HAS_GA && <GoogleAnalytics id={GA_ID} />}
    </>
  );
}
