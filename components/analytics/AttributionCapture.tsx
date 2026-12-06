"use client";

import { useEffect, useRef } from "react";
import { useConsent } from "@/lib/consent";
import { ATTRIBUTION_COOKIE, buildAttribution } from "@/lib/attribution";
import { analyticsAllowed } from "./Analytics";

/** First-touch: пишем куку один раз, только при «Принять все» и только на боевом хосте. */
export function AttributionCapture({ siteHost }: { siteHost: string }) {
  const consent = useConsent();
  // Страница входа запоминается только в памяти при первом монтировании — до согласия ничего не пишем.
  const entry = useRef<{ href: string; referrer: string } | null>(null);
  useEffect(() => {
    entry.current ??= { href: location.href, referrer: document.referrer };
  }, []);
  useEffect(() => {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    const has = document.cookie.split("; ").some((c) => c.startsWith(`${ATTRIBUTION_COOKIE}=`));
    if (consent === "necessary" && has) {
      document.cookie = `${ATTRIBUTION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
      return;
    }
    if (consent !== "all" || has || !analyticsAllowed(siteHost, location.host)) return;
    const snap = entry.current ?? { href: location.href, referrer: document.referrer };
    const value = encodeURIComponent(
      JSON.stringify(buildAttribution(new URL(snap.href), snap.referrer, new Date())),
    );
    document.cookie = `${ATTRIBUTION_COOKIE}=${value}; Path=/; Max-Age=7776000; SameSite=Lax${secure}`;
  }, [consent, siteHost]);
  return null;
}
