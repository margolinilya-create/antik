import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: { absolute: "Запись не найдена — админка RELIQUA" } };

/**
 * 404 админки — внутри layout админки (меню на месте), словами админки (C-16): устаревший id
 * предмета или статьи, опечатка в адресе. Витринный 404 («Возможно, предмет продан…») здесь не к месту.
 */
export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-stone-200 bg-white p-6">
      <h1 className="text-lg font-semibold text-stone-900">Запись не найдена</h1>
      <p className="mt-2 text-sm text-stone-600">
        Её удалили, или адрес устарел. Откройте нужный раздел в меню.
      </p>
      <Link
        href="/admin"
        className="mt-4 inline-block rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
      >
        К дашборду
      </Link>
    </div>
  );
}
