"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * «Отправлено» на месте формы карточки. Форма размонтируется — фокус переводим на
 * сообщение, а role="status" озвучивает его (WCAG 4.1.3, 2.4.3).
 */
export function FormSuccess({ id, children }: { id?: string; children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <p
      ref={ref}
      id={id}
      role="status"
      tabIndex={-1}
      className="w-full scroll-mt-28 border border-accent/40 bg-surface px-4 py-4 text-center text-sm text-ink outline-none"
    >
      {children}
    </p>
  );
}
