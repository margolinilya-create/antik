import { notFound } from "next/navigation";

/** Неизвестный адрес внутри /admin — 404 админки (с меню), а не витрины (C-16). */
export default function AdminMissingPage() {
  notFound();
}
