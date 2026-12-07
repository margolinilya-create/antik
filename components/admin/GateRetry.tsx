"use client";

import { useRouter } from "next/navigation";

/** «Повторить» на экране сбоя проверки доступа: заново запрашивает страницу с сервера. */
export function GateRetry() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="mt-4 rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
    >
      Повторить
    </button>
  );
}
