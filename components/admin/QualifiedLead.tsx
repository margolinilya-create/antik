"use client";

import { useRef, useState, useTransition } from "react";
import { qualifyInquiry } from "@/app/(admin)/admin/inquiries/qualify";
import type { QualificationState } from "@/lib/admin/qualified-lead";

type Props = { id: string; version: string; state: QualificationState; auto: boolean };

const messages = {
  unverified: "Для визита, в котором оставили заявку, переход из рекламы не подтверждён.",
  inactive: "Подтвердить заявку можно в статусе «В работе» или «Сделка».",
  expired: "Срок передачи этой конверсии в Метрику истёк.",
  sent: "Метрика приняла конверсию в обработку. Результат проверьте в отчёте Метрики.",
  pending: "Результат отправки неизвестен. Проверьте загрузку в Метрике и не отправляйте конверсию повторно.",
  prepared: "CSV для цели lead_cart_qualified готов. Загрузите его в Метрику только один раз. Повторное скачивание даст копию той же конверсии.",
};

function downloadCsv(csv: string) {
  const blob = new Blob([csv.replace(/^\uFEFF/, "")], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.download = "reliqua-metrica.csv";
  link.href = URL.createObjectURL(blob);
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}

export function QualifiedLead({ id, version, state, auto }: Props) {
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState(state);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const lock = useRef(false);
  const ready = result === "ready";
  const send = ready && auto;
  const allowed = result === "prepared" || (ready && confirmed && !error);

  function submit() {
    if (!allowed || lock.current) return;
    lock.current = true;
    setError("");
    start(async () => {
      try {
        const reply = await qualifyInquiry(id, version, send ? "send" : "csv");
        if (reply.error) {
          setError(reply.error);
        } else if (reply.sent) {
          setResult("sent");
        } else if (reply.csv) {
          setResult("prepared");
          downloadCsv(reply.csv);
        } else {
          setResult("pending");
        }
      } catch {
        if (send) setResult("pending");
        else setError("Не удалось скачать CSV. Обновите заявку и проверьте, подготовлен ли файл.");
      } finally {
        setConfirmed(false);
        lock.current = false;
      }
    });
  }

  return (
    <>
      {ready && !error && (
        <>
          <p>{send
            ? "В заметке появится отметка. Метрика получит идентификатор клика, цель lead_cart_qualified и время подтверждения без контактов и суммы."
            : "В заметке появится отметка. Загрузите CSV в Метрику один раз. В файле только идентификатор клика, цель lead_cart_qualified и время подтверждения."}</p>
          <label>
            <input type="checkbox" checked={confirmed} disabled={busy} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>Подтверждаю, что это реальный клиент, заявка не тестовая и не дублирует другую.
              Источник проверен, согласие на передачу данных действует.</span>
          </label>
        </>
      )}
      <p role="status">{busy ? (send ? "Отправляем в Метрику…" : "Готовим CSV…") : ready ? "" : messages[result]}</p>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {((ready && !error) || result === "prepared") && (
        <button type="button" className="admin-primary" disabled={busy || !allowed} onClick={submit}>
          {result === "prepared" ? "Скачать тот же CSV" : send ? "Подтвердить и отправить в Метрику" : "Подтвердить и скачать CSV"}
        </button>
      )}
    </>
  );
}
