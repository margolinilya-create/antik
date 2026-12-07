"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateInquiryStatus } from "@/app/(admin)/admin/actions";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL } from "@/lib/admin/labels";

export function InquiryStatusSelect({
  id,
  status,
  soldHere = false,
}: {
  id: string;
  status: string;
  /** Предметы проданы по этой заявке: статус только «Сделка» (C-18, сервер проверяет сам). */
  soldHere?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <select
        defaultValue={status}
        disabled={pending}
        aria-label="Статус заявки"
        onChange={(e) => {
          const el = e.currentTarget;
          const value = el.value;
          startTransition(async () => {
            const res = await updateInquiryStatus(id, value);
            setError(res.error ?? null);
            if (res.error) el.value = status; // отказ — возвращаем прежний статус в списке
            router.refresh();
          });
        }}
        className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm outline-none focus:border-stone-500"
      >
        {INQUIRY_STATUSES.map((v) => (
          <option key={v} value={v} disabled={soldHere && v !== "won"}>
            {INQUIRY_STATUS_LABEL[v]}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
