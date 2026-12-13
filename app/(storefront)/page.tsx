import type { Metadata } from "next";
import { pageMeta, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo/meta";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, Landmark, KeyRound, ArrowUpRight } from "lucide-react";
import { imageUrl } from "@/lib/supabase/storage";
import { searchItems } from "@/lib/queries/items";
import { bestEffort } from "@/lib/queries/result";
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
  const featured = items.find((item) => item.status === "in_stock" && item.image);
  // Reuse arrival covers; only missing visible categories need a small additional lookup.
  // Optional images must not block rendering the collection if a lookup fails.
  const categoryCovers = new Map(await Promise.all(categories.map(async (category) => {
    const existing = items.find((item) => item.category === category.name_ru && item.image)?.image;
    if (existing) return [category.slug, existing] as const;
    const cover = await bestEffort(async () => {
      const result = await searchItems({ category: category.slug, limit: 6, sort: "newest" });
      return result.items.find((item) => item.status === "in_stock" && item.image)?.image
        ?? result.items.find((item) => item.image)?.image ?? null;
    }, null);
    return [category.slug, cover] as const;
  })));

  return (
    <div className="space-y-10 sm:space-y-16 lg:space-y-20">
      {/* Hero — full-bleed photograph (breaks out of the 1280px container) */}
      <section className="relative -mt-10 ml-[calc(50%-50vw)] flex min-h-[clamp(21rem,48svh,28rem)] sm:min-h-[clamp(28rem,58svh,38rem)] w-screen items-end overflow-hidden md:-mt-14">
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
          <h1 className="mt-3 font-display max-w-3xl text-4xl font-medium leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Предметы с{"\u00a0"}историей
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#f6f2ea] sm:text-base">
            Антиквариат, искусство и редкие предметы. Каждый — в единственном экземпляре.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/catalog"
              className="inline-flex min-h-12 items-center gap-6 bg-[#f6f2ea] px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Смотреть коллекцию <ArrowUpRight size={17} aria-hidden />
            </Link>
            <Link href="/concierge" className="inline-flex min-h-12 items-center text-sm underline underline-offset-4 text-[#f6f2ea] focus-visible:outline-white">
              Подбор под запрос
            </Link>
          </div>
        </div>
      </section>

      {/* Latest arrivals */}
      <section className="catalog-section catalog-arrivals">
        {/* Заголовок сжимается до самого длинного слова; не хватает и этого (320 px) — ссылка уходит строкой ниже. */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-min grow basis-0">
            <p className="eyebrow text-accent">Коллекция</p>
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
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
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

      {/* Category imagery uses actual catalogue photographs; never crop or invent stock. */}
      {categories.length > 0 && (
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Навигация по коллекции</p>
              <h2 className="mt-2 font-display text-2xl font-medium sm:text-3xl">Разделы коллекции</h2>
            </div>
            <Link href="/catalog" className="gallery-text-link">Все предметы <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            {categories.map((c) => {
              const cover = categoryCovers.get(c.slug);
              return (
                <Link key={c.slug} href={`/category/${c.slug}`} className="group flex flex-col border border-line bg-surface transition-colors last:odd:col-span-2 hover:border-accent sm:last:odd:col-span-1">
                  {cover ? (
                    <div className="relative aspect-[5/3] max-h-56 bg-surface">
                      <Image src={imageUrl(cover.storage_path, { width: 700 })} alt="" fill sizes="(max-width: 640px) 50vw, 400px" className="object-contain p-3 sm:p-5" />
                    </div>
                  ) : (
                    <div aria-hidden className="flex aspect-[5/3] max-h-56 items-center justify-center bg-elevated/50"><span className="font-display text-4xl text-accent sm:text-5xl">✦</span></div>
                  )}
                  <div className="flex min-h-16 flex-1 items-center justify-between gap-2 border-t border-line p-3 sm:p-5">
                    <span className="font-display text-base font-medium leading-snug sm:text-xl group-hover:text-accent">{c.name_ru}</span>
                    <ArrowUpRight size={17} aria-hidden className="shrink-0 text-accent" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {featured && featured.image && (
        <section className="grid overflow-hidden border border-line bg-surface md:grid-cols-[1.15fr_1fr]">
          <Link href={`/item/${featured.slug}`} aria-label={featured.title_ru} className="relative aspect-[5/4] bg-elevated/40 md:aspect-auto md:min-h-96">
            <Image src={imageUrl(featured.image.storage_path, { width: 900 })} alt={featured.image.alt_ru ?? featured.title_ru} fill sizes="(max-width: 768px) 100vw, 650px" className="object-contain p-5 sm:p-10" />
          </Link>
          <div className="flex flex-col items-start justify-center p-7 sm:p-12">
            <p className="eyebrow text-accent">Предмет в фокусе</p>
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">{featured.title_ru}</h2>
            {(featured.maker || featured.era) && <p className="mt-3 text-sm text-muted">{[featured.maker, featured.era].filter(Boolean).join(" · ")}</p>}
            {featured.subtitle_ru && <p className="mt-4 leading-relaxed text-muted">{featured.subtitle_ru}</p>}
            <Link href={`/item/${featured.slug}`} className="gallery-primary mt-7">Рассмотреть предмет <ArrowUpRight size={17} aria-hidden /></Link>
          </div>
        </section>
      )}

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2">
        <div className="bg-surface p-7 sm:p-10">
          <p className="eyebrow">Для коллекционеров</p>
          <h2 className="mt-3 font-display text-2xl sm:text-3xl">Ищете особенный предмет?</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Расскажите, что хотите найти: эпоха, мануфактура, стиль или конкретный предмет.</p>
          <Link href="/concierge" className="gallery-text-link mt-5">Заказать подбор <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
        <div className="bg-surface p-7 sm:p-10">
          <p className="eyebrow">Для владельцев</p>
          <h2 className="mt-3 font-display text-2xl sm:text-3xl">Предложить антиквариат</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Опишите предмет из вашей коллекции и добавьте ссылку на фотографии.</p>
          <Link href="/sell" className="gallery-text-link mt-5">Оставить заявку <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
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

      <section className="flex flex-wrap items-center justify-between gap-5 border-y border-line py-7 sm:py-10">
        <div className="max-w-2xl">
          <p className="eyebrow">Справочник коллекционера</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl">Клейма фарфоровых мануфактур</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Изучайте марки, фабрики и признаки датировки фарфора.</p>
        </div>
        <Link href="/marki" className="gallery-text-link">Открыть справочник <ArrowUpRight size={15} aria-hidden /></Link>
      </section>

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
