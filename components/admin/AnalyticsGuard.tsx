"use client";

import { useLayoutEffect } from "react";
import { reloadPage } from "@/lib/reload";

/** Отметка в sessionStorage: документ уже перезагружали из-за счётчиков. */
const RELOADED = "reliqua-counters-reload";
const COUNTER_SRC = /^https:\/\/(mc\.yandex\.ru\/metrika\/|www\.googletagmanager\.com\/gtag\/)/;

/** Есть ли в документе счётчики витрины: Метрика (с Вебвизором) или GA. */
function countersInDocument(): boolean {
  const w = window as Window & { ym?: unknown; gtag?: unknown };
  if (typeof w.ym === "function" || typeof w.gtag === "function") return true;
  return Array.from(document.scripts).some((s) => COUNTER_SRC.test(s.src));
}

/** true — перезагрузка уже была; иначе отмечает её. */
function reloadedBefore(): boolean {
  try {
    if (sessionStorage.getItem(RELOADED)) return true;
    sessionStorage.setItem(RELOADED, "1");
  } catch {
    // Без хранилища нет защиты от цикла, но приватность важнее: в админке и на
    // входе счётчики не монтируются, после перезагрузки их уже не будет.
  }
  return false;
}

function forgetReload(): void {
  try {
    sessionStorage.removeItem(RELOADED);
  } catch {
    // Нечего сбрасывать.
  }
}

/**
 * Страж админки и входа. Счётчики витрины (после «Принять все») живут в
 * документе: клиентский переход с витрины на /login или «Назад» в /admin их не
 * выгружает, и Вебвизор записал бы заявки с ПДн покупателей. Если счётчики в
 * документе — одна перезагрузка: админка и вход их не монтируют. До отрисовки
 * (layout effect), чтобы страница успела показаться счётчику как можно меньше.
 * Если счётчики пережили перезагрузку — они не с витрины, второй раз не
 * перезагружаем.
 */
export function AnalyticsGuard() {
  useLayoutEffect(() => {
    if (!countersInDocument()) {
      forgetReload();
      return;
    }
    if (!reloadedBefore()) reloadPage();
  }, []);
  return null;
}
