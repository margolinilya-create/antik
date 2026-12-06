"use client";

import { useConsent } from "@/lib/consent";
import { YandexMetrica } from "./YandexMetrica";
import { GoogleAnalytics } from "./GoogleAnalytics";

const YM_ID = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID ?? "";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

/** Аналитика — только на боевом хосте (не локально, не на превью). */
export function analyticsAllowed(siteHost: string, locationHost: string): boolean {
  if (/^(localhost|127\.0\.0\.1)(:|$)/.test(siteHost)) return false;
  return siteHost === locationHost;
}

export function Analytics({ siteHost }: { siteHost: string }) {
  const consent = useConsent();
  if (consent !== "all") return null;
  if (typeof window === "undefined" || !analyticsAllowed(siteHost, window.location.host)) return null;
  return (
    <>
      {/^\d+$/.test(YM_ID) && <YandexMetrica id={YM_ID} />}
      {/^G-[A-Z0-9]+$/.test(GA_ID) && <GoogleAnalytics id={GA_ID} />}
    </>
  );
}
