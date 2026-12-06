"use client";

import { openConsentSettings } from "@/lib/consent";

/**
 * «Настройки cookie» в подвале: снова открывает баннер выбора — согласие по
 * 152-ФЗ можно изменить или отозвать в любой момент. Сохранённый выбор
 * действует, пока посетитель не выберет заново.
 */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => openConsentSettings()} className={className}>
      Настройки cookie
    </button>
  );
}
