"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { updateInquiryStatus } from "@/app/(admin)/admin/actions";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL } from "@/lib/admin/labels";

export function InquiryStatusSelect({
  id, status, updatedAt, soldHere = false, reservedHere = false, failed = false,
}: {
  id: string;
  status: string;
  updatedAt: string;
  soldHere?: boolean;
  reservedHere?: boolean;
  failed?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="iq-status">
      <div data-status={status}>
        <select
          value={status}
          disabled={pending || failed}
          aria-label="Статус заявки"
          onChange={(e) => {
            const value = e.target.value;
            start(async () => {
              try {
                const res = await updateInquiryStatus(id, value, updatedAt);
                setError(res.error ?? null);
                if (res.error) router.refresh();
              } catch {
                setError("Нет ответа от сервера. Обновите заявку, чтобы проверить статус.");
              }
            });
          }}>
          {INQUIRY_STATUSES.map((v) => (
            <option key={v} value={v} disabled={(soldHere && v !== "won") || (reservedHere && v !== "in_progress")}>
              {INQUIRY_STATUS_LABEL[v]}
            </option>
          ))}
        </select>
        <ChevronDown size={14} />
      </div>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
