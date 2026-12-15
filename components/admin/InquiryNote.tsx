"use client";

import { ArrowUp } from "lucide-react";
import { useState, useTransition } from "react";
import { useUnsavedItem } from "./useUnsavedItem";
import { updateInquiryNote } from "@/app/(admin)/admin/actions";

type Draft = { value: string; version: string };
type Result = Awaited<ReturnType<typeof updateInquiryNote>>;

export function InquiryNote({ id, note, updatedAt }: { id: string; note: string | null; updatedAt: string }) {
  // При обновлении статуса или резерва открытый черновик сохраняет свою исходную версию.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<Result>({});
  const [pending, start] = useTransition();
  const value = draft?.value ?? note ?? "";
  const conflict = result.conflict;
  useUnsavedItem(value !== (note ?? ""));

  function save(version: string) {
    start(async () => {
      try {
        const response = await updateInquiryNote(id, value, version);
        setResult(response);
        if (response.ok) setDraft(null);
      } catch {
        setResult({ error: "Нет ответа от сервера. Текст сохранён в поле. Попробуйте ещё раз." });
      }
    });
  }

  return (
    <section className="iq-note">
      <h3><span>Заметка</span></h3>
      <label htmlFor="inquiry-note">Внутренняя заметка</label>
      <div className="iq-note-input">
        <textarea
          id="inquiry-note"
          value={value}
          onChange={(e) => {
            setDraft({ value: e.target.value, version: draft?.version ?? updatedAt });
            if (!conflict) setResult({});
          }}
          disabled={pending}
          rows={3}
          placeholder="Добавить заметку…"
        />
        <button type="button" aria-label="Сохранить заметку" title="Сохранить заметку"
          disabled={pending || Boolean(conflict)} onClick={() => save(draft?.version ?? updatedAt)}>
          <ArrowUp size={18} />
        </button>
      </div>
      <span role="status">{pending ? "Сохранение…" : result.ok ? "Сохранено" : ""}</span>
      {result.error && <p role="alert" className="text-xs text-red-700">{result.error}</p>}
      {conflict && (
        <div className="iq-conflict">
          <p>Сейчас в заявке</p>
          <p className="whitespace-pre-wrap">{conflict.note || "Заметка пустая"}</p>
          <button type="button" disabled={pending} onClick={() => save(conflict.updatedAt)}>
            Заменить моим текстом
          </button>
          <button type="button" disabled={pending} onClick={() => {
            setDraft({ value: conflict.note ?? "", version: conflict.updatedAt });
            setResult({});
          }}>Взять текст из заявки</button>
        </div>
      )}
    </section>
  );
}
