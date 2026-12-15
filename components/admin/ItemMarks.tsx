"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setItemMarks } from "@/app/(admin)/admin/items/marks-actions";
import { REFERENCE_STATUSES } from "@/lib/reference/vocab";
import type { MarkOption } from "@/lib/queries/admin-reference";

function sameMarks(a: string[], b: string[]) {
  return a.length === b.length && a.every((id) => b.includes(id));
}

export function ItemMarks({ itemId, markIds, options, onDirty }: {
  itemId: string;
  markIds: string[];
  options: MarkOption[];
  onDirty: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const [remote, setRemote] = useState({ source: markIds, ids: markIds });
  const [draft, setDraft] = useState<{ ids: string[]; expected: string[] } | null>(null);
  const selected = draft?.ids ?? remote.ids;
  const conflict = draft !== null && !sameMarks(draft.expected, remote.ids);
  const [pick, setPick] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const byId = new Map(options.map((o) => [o.id, o]));
  const free = options.filter((o) => !selected.includes(o.id));

  if (!sameMarks(remote.source, markIds)) {
    setRemote({ source: markIds, ids: markIds });
    if (!sameMarks(remote.ids, markIds)) setMessage(null);
  }

  function change(ids: string[], expected = draft?.expected ?? remote.ids) {
    const changed = !sameMarks(ids, remote.ids);
    setMessage(null);
    setDraft(changed ? { ids, expected } : null);
    onDirty(changed);
  }

  // Переносим на актуальный набор только добавления и снятия из этой формы.
  // После объединения владелец видит итог и сохраняет его отдельно.
  function merge() {
    if (!draft) return;
    const kept = remote.ids.filter((id) => !draft.expected.includes(id) || selected.includes(id));
    const added = selected.filter((id) => !draft.expected.includes(id) && !remote.ids.includes(id));
    change([...kept, ...added], remote.ids);
  }

  function save() {
    if (!draft || conflict || pending) return;
    setMessage(null);
    start(async () => {
      try {
        const res = await setItemMarks(itemId, selected, draft.expected);
        if (!res.ok) {
          if (res.currentIds) {
            setRemote({ source: markIds, ids: res.currentIds });
            router.refresh();
          } else setMessage({ ok: false, text: res.error ?? "Не удалось сохранить марки." });
        } else {
          setMessage({ ok: true, text: "Сохранено" });
          setRemote({ source: markIds, ids: selected });
          setDraft(null);
          onDirty(false);
          router.refresh();
        }
      } catch {
        setMessage({ ok: false, text: "Нет ответа от сервера. Выбранные марки остались в форме." });
      }
    });
  }

  return (
    <fieldset disabled={pending} className="editor-marks">
      {conflict && (
        <section>
          <p className="editor-error" role="alert">Марки изменились. Сравните наборы перед сохранением.</p>
          <p className="editor-note">Сейчас в базе — {remote.ids.map((id) => {
            const m = byId.get(id);
            return m ? `${m.maker_name} — ${m.name_ru}` : "Марка вне списка";
          }).join(", ") || "марок нет"}.</p>
          <div className="flex flex-wrap gap-x-4">
            <button type="button" className="editor-link" onClick={() => change(remote.ids)}>Принять сохранённые</button>
            <button type="button" className="editor-link" onClick={merge}>Объединить изменения</button>
          </div>
          <p className="editor-note">Ваш вариант</p>
        </section>
      )}
      {!selected.length && <p className="editor-note">Марки не указаны.</p>}
      <ul>
        {selected.map((id) => {
          const m = byId.get(id);
          return (
            <li key={id}>
              <span>
                {m ? (
                  <Link href={`/admin/marks/${id}/edit`} target="_blank" rel="noopener" className="editor-link">
                    {m.maker_name} — {m.name_ru}
                  </Link>
                ) : "Марка удалена"}
                {m && m.status !== "published" && (
                  <span className="editor-note"> {REFERENCE_STATUSES[m.status]} — на сайте не видна</span>
                )}
              </span>
              <button type="button" onClick={() => change(selected.filter((x) => x !== id))} className="text-red-700">
                Убрать
              </button>
            </li>
          );
        })}
      </ul>
      <div>
        <label className="editor-field">
          Добавить марку
          <select value={pick} onChange={(e) => setPick(e.target.value)} className="editor-input">
            <option value="">—</option>
            {free.map((o) => <option key={o.id} value={o.id}>{o.maker_name} — {o.name_ru}</option>)}
          </select>
        </label>
        <button type="button" className="editor-link" disabled={!pick || selected.includes(pick)} onClick={() => {
          change([...selected, pick]);
          setPick("");
        }}>Добавить</button>
      </div>
      <div>
        <button type="button" className="admin-primary" disabled={!draft || conflict} onClick={save}>
          {pending ? "Сохранение…" : "Сохранить марки"}
        </button>
        {message && <span className={message.ok ? "editor-note" : "editor-error"} role={message.ok ? "status" : "alert"}>{message.text}</span>}
      </div>
    </fieldset>
  );
}
