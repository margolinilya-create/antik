"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createTestimonial } from "@/app/(admin)/admin/actions";

const input =
  "w-full rounded-md border border-stone-300 px-2 py-1 text-sm outline-none focus:border-stone-500";
const lbl = "block text-[11px] uppercase tracking-wide text-stone-600";

export function AddTestimonialForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [pending, start] = useTransition();

  // Не <form action>: React 19 сбрасывает форму после action, и при ошибке
  // валидации введённый текст пропал бы.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    setAdded(false);
    start(async () => {
      const res = await createTestimonial({}, fd);
      if (res.error) {
        setError(res.error);
        return;
      }
      // Форма очищается — без подтверждения неясно, ушёл ли отзыв (C-20).
      setAdded(true);
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-2 sm:grid-cols-2">
      <label className="space-y-0.5">
        <span className={lbl}>Имя</span>
        <input name="author_name" required className={input} />
      </label>
      <label className="space-y-0.5">
        <span className={lbl}>Роль / город</span>
        <input name="author_role" className={input} />
      </label>
      <label className="space-y-0.5 sm:col-span-2">
        <span className={lbl}>Текст отзыва</span>
        <textarea name="text_ru" rows={3} required className={input} />
      </label>
      <label className="space-y-0.5">
        <span className={lbl}>Оценка</span>
        <select name="rating" defaultValue="5" className={input}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-0.5">
        <span className={lbl}>Порядок</span>
        <input name="sort_order" type="number" defaultValue={0} className={input} />
      </label>
      <label className="space-y-0.5">
        <span className={lbl}>Источник</span>
        <input name="source" placeholder="Яндекс Карты" className={input} />
      </label>
      <label className="space-y-0.5">
        <span className={lbl}>Ссылка на источник (https://)</span>
        <input name="source_url" type="url" className={input} />
      </label>
      <div className="flex items-center gap-4 text-sm sm:col-span-2">
        <label className="flex items-center gap-1.5">
          <input name="is_verified" type="checkbox" /> Проверен
        </label>
        <label className="flex items-center gap-1.5">
          <input name="is_published" type="checkbox" /> Опубликован
        </label>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-stone-900 px-3 py-1.5 text-sm text-white hover:bg-stone-700 disabled:opacity-60"
        >
          {pending ? "…" : "Добавить"}
        </button>
        {added && (
          <span role="status" className="text-xs text-green-700">
            Добавлено
          </span>
        )}
        {error && (
          <span role="alert" className="text-xs text-red-700">
            {error}
          </span>
        )}
      </div>
    </form>
  );
}
