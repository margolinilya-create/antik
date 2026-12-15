import Link from "next/link";
import type { Metadata } from "next";
import { listAdminTestimonials } from "@/lib/queries/admin";
import { AddTestimonialForm } from "@/components/admin/AddTestimonialForm";
import { TestimonialEditor } from "@/components/admin/TestimonialEditor";
import { adminPageGuard } from "@/lib/supabase/auth";

export const metadata: Metadata = { title: "Отзывы" };

export const dynamic = "force-dynamic";

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  // Без роли админа страница не рендерит ничего: экран «нет доступа» рисует layout (C-15).
  if (!(await adminPageGuard())) return null;
  const unverified = (await searchParams)?.filter === "unverified";
  const rows = await listAdminTestimonials(unverified);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Отзывы</h1>
      <nav className="admin-tabs" aria-label="Проверка отзывов">
        <Link href="/admin/testimonials" aria-current={!unverified ? "page" : undefined}>Все</Link>
        <Link href="/admin/testimonials?filter=unverified" aria-current={unverified ? "page" : undefined}>
          Непроверенные
        </Link>
      </nav>
      <p className="text-sm text-stone-600">
        В звёздный рейтинг поисковиков идут только опубликованные и проверенные
        отзывы, звёзды появятся от 5 таких. Не публикуйте отзыв без источника.
      </p>
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-stone-700">Добавить отзыв</h2>
        <AddTestimonialForm />
      </section>
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <TestimonialEditor rows={rows} />
      </section>
    </div>
  );
}
