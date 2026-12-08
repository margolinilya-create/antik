"use client";

import { useState } from "react";
import { deleteDraftItem } from "@/app/(admin)/admin/actions";

export function DeleteItemButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm text-red-700 hover:bg-red-100"
      >
        Удалить черновик
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <span className="text-sm text-red-700">Точно удалить черновик?</span>
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            setError(null);
            const res = await deleteDraftItem(id);
            // При успехе action делает redirect; сюда доходим только с ошибкой.
            if (res?.error) {
              setError(res.error);
              setPending(false);
            }
          }}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
        >
          {pending ? "Удаление…" : "Да, удалить"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-sm text-stone-600 hover:text-stone-900"
        >
          Отмена
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
