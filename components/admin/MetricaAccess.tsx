"use client";

import { useState, useTransition } from "react";
import { checkQualificationAccess } from "@/app/(admin)/admin/inquiries/qualify";

export function MetricaAccess({ auto }: { auto: boolean }) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  if (!auto) return (
    <p>Передача через CSV вручную. Токен API Метрики на сервере не настроен.</p>
  );

  function check() {
    start(async () => {
      try {
        setMessage(await checkQualificationAccess());
      } catch {
        setMessage("Не удалось связаться с сервером. Повторите проверку позже.");
      }
    });
  }

  return (
    <details>
      <summary className="cursor-pointer">Передача через API после подтверждения</summary>
      <p>Проверка только читает историю загрузок. Сведения о заявке не передаются.</p>
      <button type="button" className="underline underline-offset-4" onClick={check} disabled={pending}>
        Проверить доступ к Метрике
      </button>
      <p role="status">{pending ? "Проверяем доступ…" : message}</p>
    </details>
  );
}
