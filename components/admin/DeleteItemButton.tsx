"use client";

import { useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { deleteDraftItem } from "@/app/(admin)/admin/actions";

export function DeleteItemButton({ id, version, onPending }: { id: string; version: string; onPending: (busy: boolean) => void }) {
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
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-red-700">Точно удалить черновик?</span>
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            setError(null);
            onPending(true);
            try {
              const res = await deleteDraftItem(id, version);
              if (res?.error) setError(res.error);
            } catch (error) {
              unstable_rethrow(error);
              setError("Нет ответа от сервера. Проверьте список предметов перед повторным удалением.");
            }
            setPending(false);
            onPending(false);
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
