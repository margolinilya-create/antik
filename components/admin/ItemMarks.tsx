"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setItemMarks } from "@/app/(admin)/admin/items/marks-actions";
import { REFERENCE_STATUSES } from "@/lib/reference/vocab";
import type { MarkOption } from "@/lib/queries/admin-reference";

/**
 * Марки справочника на предмете: «Клеймо» в карточке предмета и блок «Предметы галереи с этой
 * маркой» на странице марки. Набор сохраняется целиком (RPC set_item_marks).
 */
export function ItemMarks({ itemId, markIds, options }: { itemId: string; markIds: string[]; options: MarkOption[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(markIds);
  const [pick, setPick] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const byId = new Map(options.map((o) => [o.id, o]));
  const free = options.filter((o) => !selected.includes(o.id));
  const dirty = selected.length !== markIds.length || selected.some((id) => !markIds.includes(id));

  function save() {
    setMessage(null);
    start(async () => {
      const res = await setItemMarks(itemId, selected);
      if (res.error) setMessage({ ok: false, text: res.error });
      else {
        setMessage({ ok: true, text: "Сохранено" });
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3">
      {selected.length === 0 ? (
        <p className="text-sm text-stone-500">Марки не указаны.</p>
      ) : (
        <ul className="divide-y divide-stone-100 text-sm">
          {selected.map((id) => {
            const m = byId.get(id);
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {m ? (
                    <Link href={`/admin/marks/${id}/edit`} className="hover:underline">
                      {m.maker_name} — {m.name_ru}
                    </Link>
                  ) : (
                    "Марка удалена"
                  )}
                  {m && m.status !== "published" && (
                    <span className="ml-2 text-xs text-stone-400">{REFERENCE_STATUSES[m.status]} — на сайте не видна</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected((s) => s.filter((x) => x !== id))}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  Убрать
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-stone-500">
          Добавить марку
          <select
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            className="block w-80 max-w-full rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm"
          >
            <option value="">—</option>
            {free.map((o) => (
              <option key={o.id} value={o.id}>
                {o.maker_name} — {o.name_ru}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!pick}
          onClick={() => {
            setSelected((s) => [...s, pick]);
            setPick("");
          }}
          className="rounded-md border border-stone-300 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-60"
        >
          Добавить
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || !dirty}
          onClick={save}
          className="rounded-md bg-stone-900 px-5 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
        >
          {pending ? "Сохранение…" : "Сохранить марки"}
        </button>
        {message && (
          <span className={`text-sm ${message.ok ? "text-green-700" : "text-red-700"}`} role={message.ok ? "status" : "alert"}>
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}
