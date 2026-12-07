"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTaxonomyTerm } from "@/app/(admin)/admin/actions";

type Table = "categories" | "eras" | "materials" | "techniques" | "makers";

export function AddTermForm({ table, groupTitle }: { table: Table; groupTitle: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  // Раздел по умолчанию создаётся скрытым (C-11): на витрине не появится пустая плитка.
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    setPending(true);
    setError(null);
    const res = await createTaxonomyTerm(
      table,
      table === "categories" ? { name_ru: name, is_visible: visible } : { name_ru: name },
    );
    setPending(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setName("");
    setVisible(false);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap gap-2">
      {/* Видимая подпись (не placeholder): имя поля — «Новое значение: <справочник>». */}
      <label htmlFor={`add-term-${table}`} className="w-full text-xs font-medium text-stone-600">
        Новое значение<span className="sr-only">: {groupTitle}</span>
      </label>
      <input
        id={`add-term-${table}`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="min-w-0 flex-1 rounded-md border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-stone-500"
      />
      <button
        type="submit"
        disabled={pending}
        aria-label="Добавить"
        className="rounded-md bg-stone-900 px-3 py-1.5 text-sm text-white hover:bg-stone-700 disabled:opacity-60"
      >
        <span aria-hidden>+</span>
      </button>
      {table === "categories" && (
        <label className="flex w-full items-center gap-2 text-xs text-stone-600">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          Сразу показывать на витрине
        </label>
      )}
      {error && (
        <p role="alert" className="w-full text-xs text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
