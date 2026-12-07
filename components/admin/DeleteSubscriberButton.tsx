"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSubscriber } from "@/app/(admin)/admin/subscribers/actions";

export function DeleteSubscriberButton({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Удалить ${email}? Это отзыв согласия: адрес удаляется навсегда.`)) return;
          setError(null);
          start(async () => {
            const res = await deleteSubscriber(id);
            if (res.error) setError(res.error);
            else router.refresh();
          });
        }}
        className="text-xs text-red-700 hover:text-red-700 disabled:opacity-50"
      >
        {pending ? "…" : "Удалить"}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </span>
  );
}
