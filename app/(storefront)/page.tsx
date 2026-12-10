import type { Metadata } from "next";
import { pageMeta, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo/meta";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, Landmark, KeyRound } from "lucide-react";
import { searchItems } from "@/lib/queries/items";
import { listTestimonials, listFeaturedJournalPosts } from "@/lib/queries/content";
import { listVisibleCategories } from "@/lib/queries/taxonomy";
import { listBrands } from "@/lib/queries/makers";
import { ItemCard } from "@/components/catalog/ItemCard";
import { JournalCard } from "@/components/journal/JournalCard";
import { MakerSpotlight } from "@/components/marketing/MakerSpotlight";
import { GuaranteesStrip } from "@/components/marketing/GuaranteesStrip";
import { Testimonials } from "@/components/marketing/Testimonials";
import { Newsletter } from "@/components/marketing/Newsletter";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  path: "/",
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
});

const MARKERS = [
  { Icon: Sparkles, title: "Кураторский отбор" },
  { Icon: Landmark, title: "Европейское наследие" },
  { Icon: KeyRound, title: "Предметы с\u00a0историей" },
];

export default async function HomePage() {
  const [{ items }, testimonials, posts, categories, makers] =
    await Promise.all([
      searchItems({ limit: 8, sort: "newest" }),
      listTestimonials(3),
      listFeaturedJournalPosts(3),
      listVisibleCategories(),
      listBrands(),
    ]);
  const spotlightMakers = makers.filter((m) => m.tagline_ru).slice(0, 3);

  return (
    <div className="space-y-10 sm:space-y-16 lg:space-y-20">
      {/* Hero — full-bleed photograph (breaks out of the 1280px container) */}
      <section className="relative -mt-10 ml-[calc(50%-50vw)] flex min-h-[clamp(20rem,50svh,32rem)] w-screen items-end overflow-hidden md:-mt-14">
        <Image
          src="/hero-gallery.jpg"
          alt=""
          fill
          // LCP главной: eager + fetchPriority="high" вместо устаревшего priority (Next 16); preload-ссылку
          // с fetchPriority="high" React 19 поднимает в <head> сам.
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-12 text-[#f6f2ea]">
          <p className="text-xs uppercase tracking-[0.34em] text-[#e7dcc6]">
            Антикварная галерея
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium leading-tight tracking-tight sm:text-6xl">
            Предметы с{"\u00a0"}историей
          </h1>
          <div className="mt-6 flex">
            <Link
              href="/catalog"
              className="bg-[#f6f2ea] px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Смотреть коллекцию
            </Link>
          </div>
        </div>
      </section>

      {/* Latest arrivals */}
      <section>
        {/* Заголовок сжимается до самого длинного слова; не хватает и этого (320 px) — ссылка уходит строкой ниже. */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-min grow basis-0">
            <p className="eyebrow text-accent">В наличии</p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight sm:text-3xl">
              Новые поступления
            </h2>
          </div>
          <Link
            href="/catalog"
            className="link-underline shrink-0 whitespace-nowrap pb-1 text-xs font-medium uppercase tracking-[0.18em] text-muted hover:text-ink"
          >
            Весь каталог
          </Link>
        </div>
        {items.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              // No priority here: the full-bleed hero is the LCP — let arrivals lazy-load.
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-line px-4 py-16 text-center text-sm text-muted">
            Каталог пока пуст.
          </p>
        )}
      </section>

      {/* Intro — gallery statement + line-icon trust markers */}
      <section className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div>
          <p className="text-base leading-relaxed text-muted sm:text-lg">
            RELIQUA — галерея и источник исключительного антиквариата и предметов
            с историей, отобранных за красоту, мастерство и непреходящую ценность.
          </p>
          <Link
            href="/about"
            className="link-underline mt-6 inline-block pb-1 text-xs font-medium uppercase tracking-[0.2em] text-ink"
          >
            О RELIQUA
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {MARKERS.map(({ Icon, title }) => (
            <div key={title} className="flex flex-col items-center text-center">
              <Icon className="size-7 text-ink" strokeWidth={1} aria-hidden />
              <p className="mt-4 text-[0.62rem] uppercase leading-relaxed tracking-[0.18em] text-muted">
                {title}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust */}
      <GuaranteesStrip />

      {/* Categories — driven by the DB so the storefront set is editable. */}
      {categories.length > 0 && (
        <section>
          <div className="mb-8 flex items-center gap-6">
            <p className="eyebrow">Разделы коллекции</p>
            <div className="gold-rule flex-1" />
          </div>
          <div className="grid grid-cols-2 gap-px overflow-hidden border border-line bg-line sm:grid-cols-3">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className="group bg-bg px-5 py-10 text-center transition-colors last:odd:col-span-2 hover:bg-surface sm:last:odd:col-span-1"
              >
                <span className="text-sm font-medium uppercase tracking-[0.16em] text-muted transition-colors group-hover:text-accent">
                  {c.name_ru}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Social proof */}
      <Testimonials items={testimonials} />

      {/* Maker spotlight */}
      <MakerSpotlight makers={spotlightMakers} />

      {/* Топ журнала */}
      {posts.length > 0 && (
        <section>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-min grow basis-0">
              <p className="eyebrow text-accent">Топ журнала</p>
              <h2 className="mt-2 font-display text-2xl font-medium tracking-tight sm:text-3xl">
                Гиды коллекционеру
              </h2>
            </div>
            <Link
              href="/journal"
              className="link-underline shrink-0 whitespace-nowrap pb-1 text-xs font-medium uppercase tracking-[0.18em] text-muted hover:text-ink"
            >
              Все статьи →
            </Link>
          </div>
          <div className="grid gap-px border border-line bg-line md:grid-cols-3">
            {posts.map((p) => (
              <JournalCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="border border-line bg-surface p-8 sm:p-12">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight sm:text-3xl">
              Новые поступления — первыми
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Подпишитесь, и мы сообщим о новых предметах в коллекции раньше
              остальных. Без спама — только стоящее.
            </p>
          </div>
          <Newsletter source="home" />
        </div>
      </section>
    </div>
  );
}
