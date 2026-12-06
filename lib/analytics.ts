"use client";

import { useEffect, useRef } from "react";
import { readConsent } from "@/lib/consent";

export type Goal =
  | "lead_cart" | "lead_offer" | "lead_media" | "lead_sell" | "lead_sourcing" | "lead_waitlist"
  | "subscribe" | "phone_click" | "email_click" | "messenger_click";

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Цель в Метрику и GA — только при согласии «Принять все». Без согласия счётчики
 * не загружены; после отзыва счётчик может оставаться в памяти страницы до её
 * перезагрузки — поэтому согласие проверяется на каждом вызове.
 */
export function reachGoal(goal: Goal): void {
  if (typeof window === "undefined" || readConsent() !== "all") return;
  const id = Number(process.env.NEXT_PUBLIC_YANDEX_METRICA_ID);
  try {
    if (id && window.ym) window.ym(id, "reachGoal", goal);
    window.gtag?.("event", goal);
  } catch {
    /* аналитика не должна ломать форму */
  }
}

/** Цель один раз, когда server action вернул ok. */
export function useGoalOnSuccess(ok: boolean | undefined, goal: Goal): void {
  const sent = useRef(false);
  useEffect(() => {
    if (ok && !sent.current) {
      sent.current = true;
      reachGoal(goal);
    }
  }, [ok, goal]);
}
