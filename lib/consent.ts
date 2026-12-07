"use client";

import { useSyncExternalStore } from "react";

export type Consent = "all" | "necessary";
export const CONSENT_KEY = "antik-cookie-consent";
const EVENT = "reliqua:consent";

/**
 * «Настройки cookie» из подвала: номер последнего открытия, 0 — закрыты. Номер,
 * а не флаг: повторное нажатие при уже открытом баннере тоже меняет снимок, и
 * баннер снова забирает фокус. Живёт только в памяти документа: новых ключей в
 * хранилище нет, после перезагрузки настройки закрыты.
 */
let settingsRequest = 0;
let settingsRequests = 0;

/**
 * Старое «1» (баннер до 0.14.0: одна кнопка, «для работы сайта и аналитики») не
 * покрывает Вебвизор и источник перехода в заявке — это не выбор, баннер
 * спросит заново.
 */
export function parseConsent(raw: string | null): Consent | null {
  if (raw === "all") return "all";
  if (raw === "necessary") return "necessary";
  return null;
}

export function readConsent(): Consent | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY));
  } catch {
    return "necessary"; // хранилище закрыто — без аналитики и без баннера
  }
}

export function writeConsent(c: Consent): void {
  settingsRequest = 0;
  try {
    localStorage.setItem(CONSENT_KEY, c);
  } catch {
    /* хранилище закрыто — выбор живёт до перезагрузки */
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * «Настройки cookie» в подвале: снова показать выбор — согласие по 152-ФЗ
 * можно изменить или отозвать в любой момент. Сохранённый выбор не стирается:
 * пока посетитель не выбрал заново, всё работает как раньше. Сигнал — то же
 * событие `reliqua:consent`.
 */
export function openConsentSettings(): void {
  settingsRequest = ++settingsRequests;
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribe, readConsent, () => null);
}

/** Нужен ли баннер: выбор ещё не сделан или открыты «Настройки cookie» (снимок для баннера). */
export function needsConsent(): boolean {
  return settingsRequest > 0 || readConsent() === null;
}

function getSettingsRequest(): number {
  return settingsRequest;
}

/**
 * Номер открытия «Настроек cookie»: меняется при каждом нажатии в подвале; 0 —
 * настройки закрыты (баннер если и виден, то потому, что выбора ещё нет). На
 * сервере — 0.
 */
export function useConsentSettingsRequest(): number {
  return useSyncExternalStore(subscribe, getSettingsRequest, () => 0);
}

/**
 * Показывать ли баннер. Серверный снимок — false: баннер не рендерится ни на
 * сервере, ни при гидратации (иначе он мигал бы у всех вернувшихся посетителей),
 * а появляется уже на клиенте, если выбора нет или открыты «Настройки cookie».
 */
export function useNeedsConsent(): boolean {
  return useSyncExternalStore(subscribe, needsConsent, () => false);
}
