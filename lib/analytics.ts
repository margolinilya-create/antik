"use client";

import { useEffect, useRef } from "react";
import { readConsent } from "@/lib/consent";

export type Goal =
  | "lead_cart" | "lead_offer" | "lead_media" | "lead_sell" | "lead_sourcing" | "lead_waitlist"
  | "subscribe" | "phone_click" | "email_click" | "messenger_click"
  | "share_click" | "sticky_cta_click" | "lightbox_open";

/** Параметры цели: канал, место на странице. Только служебные строки, без ПДн. */
export type GoalParams = Record<string, string>;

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
export function reachGoal(goal: Goal, params?: GoalParams): void {
  if (typeof window === "undefined" || readConsent() !== "all") return;
  const id = Number(process.env.NEXT_PUBLIC_YANDEX_METRICA_ID);
  const extra = params ? [params] : [];
  try {
    if (id && window.ym) window.ym(id, "reachGoal", goal, ...extra);
    window.gtag?.("event", goal, ...extra);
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
