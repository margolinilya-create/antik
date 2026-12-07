"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Раскрываемая форма карточки предмета. «Отмена» размонтирует форму — без этого фокус
 * улетел бы в <body>; возвращаем его на кнопку, которая форму открыла (WCAG 2.4.3).
 */
export function useFormToggle() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (open || !returnFocus.current) return;
    returnFocus.current = false;
    trigger.current?.focus();
  }, [open]);

  const cancel = () => {
    returnFocus.current = true;
    setOpen(false);
  };

  return { open, setOpen, trigger, cancel };
}
