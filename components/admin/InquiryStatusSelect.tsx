"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateInquiryStatus } from "@/app/(admin)/admin/actions";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL } from "@/lib/admin/labels";

export function InquiryStatusSelect({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <select
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const value = e.target.value;
        startTransition(async () => {
          await updateInquiryStatus(id, value);
          router.refresh();
        });
      }}
      className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm outline-none focus:border-stone-500"
    >
      {INQUIRY_STATUSES.map((v) => (
        <option key={v} value={v}>{INQUIRY_STATUS_LABEL[v]}</option>
      ))}
    </select>
  );
}
