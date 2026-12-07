"use client";

import { useEffect, useRef, type ReactNode } from "react";

const CARD = "w-full scroll-mt-28 border border-accent/40 bg-surface px-4 py-4 text-center text-sm text-ink";

/**
 * «Отправлено» на месте формы заявки или подписки. Форма размонтируется — фокус переводим на
 * сообщение, а role="status" озвучивает его (WCAG 4.1.3, 2.4.3). Одно и то же во всех семи формах.
 * `className` заменяет вид по умолчанию (карточка формы предмета).
 */
export function FormSuccess({
  id,
  className = CARD,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} id={id} role="status" tabIndex={-1} className={`${className} outline-none`}>
      {children}
    </div>
  );
}
