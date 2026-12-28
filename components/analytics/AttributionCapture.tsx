"use client";

import { useEffect, useRef } from "react";
import { useConsent } from "@/lib/consent";
import { ATTRIBUTION_COOKIE, buildAttribution, paidVisit, VISIT_MS } from "@/lib/attribution";
import { setCurrentVisit } from "@/lib/current-visit";
import { analyticsAllowed } from "./Analytics";

/** Первый переход сохраняем в cookie, свежий рекламный вход живёт только в документе. */
export function AttributionCapture({ siteHost }: { siteHost: string }) {
  const consent = useConsent();
  const entry = useRef<{ href: string; referrer: string; at: number } | null>(null);
  useEffect(() => {
    entry.current ??= { href: location.href, referrer: document.referrer, at: Date.now() };
    return () => setCurrentVisit(null);
  }, []);
  useEffect(() => {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    const has = document.cookie.split("; ").some((c) => c.startsWith(`${ATTRIBUTION_COOKIE}=`));
    if (consent === "necessary") {
      entry.current = null;
      setCurrentVisit(null);
      if (has) document.cookie = `${ATTRIBUTION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
      return;
    }
    if (consent !== "all" || !analyticsAllowed(siteHost, location.host)) return;
    const now = Date.now();
    const snap = entry.current;
    const current = new URL(location.href);
    const changedSource = [...current.searchParams.keys()].some((k) =>
      k.startsWith("utm_") || ["yclid", "gclid", "ysclid", "_openstat"].includes(k));
    const reuse = snap && now >= snap.at && now - snap.at < VISIT_MS && (!changedSource || current.href === snap.href);
    const url = reuse ? new URL(snap.href) : current;
    setCurrentVisit(snap && reuse ? paidVisit(url, snap.at, now) : null);
    if (has) return;
    const value = encodeURIComponent(JSON.stringify(buildAttribution(url, reuse ? snap.referrer : "", new Date(now))));
    document.cookie = `${ATTRIBUTION_COOKIE}=${value}; Path=/; Max-Age=7776000; SameSite=Lax${secure}`;
  }, [consent, siteHost]);
  return null;
}
