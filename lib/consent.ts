"use client";

import { useSyncExternalStore } from "react";

export type Consent = "all" | "necessary";
export const CONSENT_KEY = "antik-cookie-consent";
const EVENT = "reliqua:consent";

/**
 * Открыты ли «Настройки cookie» из подвала. Живёт только в памяти документа:
 * новых ключей в хранилище нет, после перезагрузки настройки закрыты.
 */
let settingsOpen = false;

/** «1» — согласие из старого баннера («для работы сайта и аналитики») = всё. */
export function parseConsent(raw: string | null): Consent | null {
  if (raw === "all" || raw === "1") return "all";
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
  settingsOpen = false;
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
  settingsOpen = true;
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
  return settingsOpen || readConsent() === null;
}

function isSettingsOpen(): boolean {
  return settingsOpen;
}

/** Баннер открыт из «Настроек cookie», а не потому, что выбора нет. На сервере — false. */
export function useConsentSettingsOpen(): boolean {
  return useSyncExternalStore(subscribe, isSettingsOpen, () => false);
}

/**
 * Показывать ли баннер. Серверный снимок — false: баннер не рендерится ни на
 * сервере, ни при гидратации (иначе он мигал бы у всех вернувшихся посетителей),
 * а появляется уже на клиенте, если выбора нет или открыты «Настройки cookie».
 */
export function useNeedsConsent(): boolean {
  return useSyncExternalStore(subscribe, needsConsent, () => false);
}
